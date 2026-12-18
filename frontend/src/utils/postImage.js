import { Platform } from "react-native";

import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
// Bisherige API, ab SDK 56 unter /legacy (Umstieg auf die neue API: eigenes Ticket)
import * as MediaLibrary from "expo-media-library/legacy";

// Längste Seite eines Galerie-Fotos nach dem Umwandeln. Das Backend rechnet ohnehin auf 1440 px Breite herunter
// (DISPLAY_WIDTH in backend/src/modules/media/media.ts); 2048 lässt auch bei Hochformat genug Reserve.
export const POST_IMAGE_MAX_SIZE = 2048;
// JPEG-Qualität: kaum sichtbarer Verlust, typisch 0,3–1 MB pro Foto, also weit unter dem 10-MB-Limit
export const POST_IMAGE_QUALITY = 0.8;

// Galerie-Foto (expo-media-library) → JPEG-Datei für uploadImage, wie bei großen Foto-Apps:
// - iOS liefert ph://-URIs ohne Dateiendung, daraus kann der Upload weder lesen noch den Bildtyp bestimmen;
//   deshalb zuerst die lokale Datei (localUri) holen.
// - Jedes Galerie-Foto wird neu als JPEG gespeichert, nicht nur HEIC/HEIF (iPhone-Kamera, manche Android-Geräte):
//   ein Weg für alle Formate, kleine Uploads statt bis zu 10 MB, und EXIF-Daten (z. B. GPS-Standort) fallen weg.
// - Verkleinert wird schon beim Dekodieren (maxWidth/maxHeight), so liegt das volle Kamerabild nie im Speicher.
//   Kleinere Bilder werden nicht vergrößert.
// Bilder aus dem System-Dateidialog (ohne id) bleiben unverändert: der liefert auf iOS schon JPEG (Compatible).
export const resolvePostImage = async (media) => {
  if (!media?.id || Platform.OS === "web") return media;
  const info = await MediaLibrary.getAssetInfoAsync(media.id);
  const context = ImageManipulator.manipulate(info?.localUri || media.uri, {
    maxWidth: POST_IMAGE_MAX_SIZE,
    maxHeight: POST_IMAGE_MAX_SIZE
  });
  let image;
  try {
    image = await context.renderAsync();
    const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: POST_IMAGE_QUALITY });
    // fileSize des Originals passt nicht mehr zur neuen Datei: weglassen, das Backend prüft die Größe verbindlich
    const { fileSize, ...rest } = media;
    return { ...rest, uri: result.uri, mimeType: "image/jpeg", width: result.width, height: result.height };
  } finally {
    // Native Bilddaten sofort freigeben statt auf die Garbage Collection zu warten
    image?.release();
    context.release();
  }
};
