import { Platform } from "react-native";

// Bisherige API, ab SDK 56 unter /legacy (Umstieg auf die neue API: eigenes Ticket)
import * as MediaLibrary from "expo-media-library/legacy";

// Galerie-Foto (expo-media-library) → Datei für uploadImage.
// iOS liefert ph://-URIs ohne Dateiendung: daraus kann der Upload weder lesen noch den Bildtyp bestimmen,
// deshalb die lokale Datei (localUri) holen. Bilder aus dem System-Dateidialog (ohne id) bleiben unverändert.
// Hinweis: HEIC-Fotos bleiben HEIC; das Backend lehnt sie ab (uploadImage → unsupported_image_type).
export const resolvePostImage = async (media) => {
  if (!media?.id || Platform.OS === "web") return media;
  const info = await MediaLibrary.getAssetInfoAsync(media.id);
  return { ...media, uri: info?.localUri || media.uri };
};
