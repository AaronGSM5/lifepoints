import { queryOptions } from "@tanstack/react-query";

import { mapMe } from "./profileMappers";
import { apiRequest } from "../client/api";

export const profileKeys = {
  me: ["profile", "me"],
  // Gerade hochgeladenes Profilbild, das der worker noch verarbeitet (nur im Speicher, nie im Store)
  avatarUpload: ["profile", "avatarUpload"],
  // In dieser App-Sitzung wurde ein Profilbild hochgeladen (nur im Speicher): Nur dann zeigt die App den Hinweis zu
  // einem abgelehnten Bild; nach einem Neustart oder Wegtippen (false) nicht mehr
  avatarAttempt: ["profile", "avatarAttempt"]
};

// Nach dem Speichern eines neuen Profilbilds lädt GET /me regelmäßig nach, bis die neue URL da ist
export const AVATAR_REFETCH_MS = 3000;
// Höchstens so lange: Der worker braucht normalerweise Sekunden. Wird das Bild abgelehnt oder bleibt der Job
// hängen, zeigt die App danach wieder das Bild vom Backend.
export const AVATAR_PROCESSING_MAX_AGE_MS = 2 * 60 * 1000;

// Das hochgeladene Bild wird noch verarbeitet: GET /me liefert weiter das alte Bild und das Hochladen ist jung genug.
// Meldet das Backend das Bild als abgelehnt, endet das Warten sofort.
export const isAvatarProcessing = (upload, profile, now = Date.now()) =>
  Boolean(upload && profile) &&
  profile.avatarStatus !== "rejected" &&
  profile.avatar === upload.previousAvatar &&
  now - upload.startedAt < AVATAR_PROCESSING_MAX_AGE_MS;

// GET /me: eigenes Profil mit Fortschritt
export const createProfileQueryOptions = () =>
  queryOptions({
    queryKey: profileKeys.me,
    queryFn: async () => mapMe(await apiRequest("/me"))
  });

// Laufendes Profilbild-Hochladen { uri, previousAvatar, startedAt }: nur per setQueryData befüllt, nie geladen
export const createAvatarUploadQueryOptions = () =>
  queryOptions({
    queryKey: profileKeys.avatarUpload,
    queryFn: () => null,
    enabled: false,
    staleTime: Infinity
  });

// Profilbild in dieser Sitzung hochgeladen (true/false): nur per setQueryData befüllt, nie geladen
export const createAvatarAttemptQueryOptions = () =>
  queryOptions({
    queryKey: profileKeys.avatarAttempt,
    queryFn: () => false,
    enabled: false,
    staleTime: Infinity
  });
