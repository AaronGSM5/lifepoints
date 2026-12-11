import { useMutation, useQueryClient } from "@tanstack/react-query";

import { mapMe, toUpdateMeBody } from "./profileMappers";
import { profileKeys } from "./profileOptions";
import { apiRequest } from "../client/api";
import { uploadImage } from "../media/uploadImage";

// PATCH /me: Name, Benutzername, Bio und optional ein neues Profilbild.
// avatarImage (Asset aus dem ImagePicker): erst hochladen (POST /media/uploads + Direkt-Upload), dann ein PATCH mit
// allen Feldern und avatarMediaId, damit das Profil nie halb gespeichert wird.
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ avatarImage, ...formData }) => {
      const avatarMediaId = avatarImage ? await uploadImage(avatarImage, "avatar") : undefined;
      const body = toUpdateMeBody(formData, avatarMediaId);
      return mapMe(await apiRequest("/me", { method: "PATCH", body: JSON.stringify(body) }));
    },
    onSuccess: (profile, { avatarImage }) => {
      if (avatarImage) {
        // Bis der worker das Bild verarbeitet hat, liefert GET /me noch das alte. So lange zeigt die App das
        // gewählte Bild als Vorschau (nur im Query-Cache, nie im Store) und lädt GET /me nach (useSyncProfile).
        const previousAvatar = queryClient.getQueryData(profileKeys.me)?.avatar ?? profile.avatar ?? null;
        queryClient.setQueryData(profileKeys.avatarUpload, {
          uri: avatarImage.uri,
          previousAvatar,
          startedAt: Date.now()
        });
      }
      queryClient.setQueryData(profileKeys.me, profile);
    }
  });
};
