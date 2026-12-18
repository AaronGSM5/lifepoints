import { Platform } from "react-native";

import { apiRequest } from "../client/api";

// Bildtypen, die das Backend annimmt (backend/src/contracts/media.ts, ImageContentType)
const CONTENT_TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const ALLOWED = new Set(Object.values(CONTENT_TYPES));
// Größenlimit wie MAX_UPLOAD_BYTES im Backend (backend/src/contracts/media.ts); vor der Upload-Anfrage geprüft
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Fehler mit `code` wie bei apiRequest, damit Screens ihn per Code übersetzen können
const uploadError = (code, extra = {}) => Object.assign(new Error(code), { code, ...extra });

// Content-Type eines gewählten Bildes: aus dem Picker (mimeType), sonst aus Data-URI oder Dateiendung
export const getImageContentType = ({ uri, mimeType } = {}) => {
  const fromPicker = mimeType === "image/jpg" ? "image/jpeg" : mimeType;
  if (fromPicker) return ALLOWED.has(fromPicker) ? fromPicker : null;
  const dataUri = /^data:(image\/[a-z]+);/i.exec(uri || "");
  if (dataUri) return getImageContentType({ mimeType: dataUri[1].toLowerCase() });
  const extension = /\.([a-z0-9]+)(?:\?.*)?$/i.exec(uri || "")?.[1]?.toLowerCase();
  return CONTENT_TYPES[extension] ?? null;
};

// Schnelle Vorab-Prüfung eines gewählten Bildes (Typ, Größe), noch ohne Netzwerk. Gibt den Fehlercode zurück, den
// uploadImage später auch wirft, oder null. Rein für die Rückmeldung beim Auswählen: das Backend prüft verbindlich.
export const getImageError = ({ uri, mimeType, fileSize } = {}) => {
  if (!getImageContentType({ uri, mimeType })) return "unsupported_image_type";
  if (fileSize && fileSize > MAX_UPLOAD_BYTES) return "image_too_large";
  return null;
};

// Dateiteil für das multipart-Formular: im Web als Blob, auf dem Gerät als { uri, name, type }
const toFilePart = async (uri, contentType) => {
  const name = `upload.${contentType.split("/")[1]}`;
  if (Platform.OS === "web") {
    // Lokale Blob-/Data-URI des Pickers lesen, kein Backend-Aufruf
    const blob = await (await fetch(uri)).blob();
    return [blob, name];
  }
  return [{ uri, name, type: contentType }];
};

// Multipart-POST auf dem Gerät per XMLHttpRequest statt fetch: Seit Expo SDK 58 ist das globale fetch expo/fetch, und
// das kann keine Dateiteile im React-Native-Format ({ uri, name, type }) senden ("Unsupported FormDataPart
// implementation"). Das XMLHttpRequest von React Native liest die Datei selbst von der uri. Ergebnis wie fetch: ok, status.
// Ohne eigenes Limit kann ein Upload bei hängendem Netz ewig laufen. 2 min reichen auch für 10 MB bei langsamem Mobilnetz.
export const UPLOAD_TIMEOUT_MS = 2 * 60 * 1000;

const postFormNative = (url, body) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.onload = () => resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status });
    xhr.onerror = () => reject(new Error("Upload: Netzwerkfehler"));
    xhr.ontimeout = () => reject(new Error("Upload: Zeitüberschreitung"));
    // Abbruch (z. B. durch das System) beendet das Promise ebenfalls, sonst bliebe der Screen im Ladezustand
    xhr.onabort = () => reject(new Error("Upload: abgebrochen"));
    xhr.send(body);
  });

// Signierter Direkt-Upload: POST /media/uploads liefert URL und Felder, danach multipart-POST an den Speicher
// (alle Felder, zuletzt die Datei). Gibt die mediaId für POST /posts bzw. PATCH /me zurück.
// Der Upload geht direkt an den Speicher (S3/RustFS), nicht an die API; deshalb nicht über apiRequest.
export const uploadImage = async ({ uri, mimeType, fileSize }, purpose) => {
  const contentType = getImageContentType({ uri, mimeType });
  if (!contentType) throw uploadError("unsupported_image_type");
  // Zu große Bilder ablehnen, bevor das Backend einen Upload-Eintrag anlegt
  if (fileSize && fileSize > MAX_UPLOAD_BYTES) throw uploadError("image_too_large");

  const { mediaId, upload, maxBytes } = await apiRequest("/media/uploads", {
    method: "POST",
    body: JSON.stringify({ purpose, contentType })
  });
  // Zweite Sicherung, falls das Backend ein kleineres Limit meldet
  if (fileSize && maxBytes && fileSize > maxBytes) throw uploadError("image_too_large");

  const formData = new FormData();
  Object.entries(upload.fields || {}).forEach(([key, value]) => formData.append(key, value));
  formData.append("file", ...(await toFilePart(uri, contentType)));

  // Im Web liegt der Speicher auf einer anderen Origin ohne CORS-Header: der Browser sendet den Upload, verbietet aber
  // das Lesen der Antwort. Mit no-cors bleibt die Antwort unlesbar (opaque); ob die Datei angekommen ist, prüft der
  // Server beim Verwenden der mediaId (POST /posts → media_not_uploaded).
  const isWeb = Platform.OS === "web";
  let response;
  try {
    response = isWeb
      ? await fetch(upload.url, { method: "POST", body: formData, mode: "no-cors" })
      : await postFormNative(upload.url, formData);
  } catch (error) {
    throw uploadError("upload_failed", { cause: error });
  }
  // Abgelehnt (z. B. Signatur abgelaufen, Datei größer als erlaubt): S3 antwortet mit 4xx
  if (!isWeb && !response.ok) throw uploadError("upload_failed", { status: response.status });
  return mediaId;
};
