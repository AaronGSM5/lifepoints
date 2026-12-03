import { useEffect } from "react";

import { useMyProfile } from "@/api/profile/useMyProfile";
import useStore from "@/store/useStore";

// Übernimmt die Stammdaten aus GET /me in den Store, damit Posts und Feed den echten Benutzernamen nutzen.
// Ein lokal gewähltes Profilbild bleibt erhalten, solange das Backend keins liefert.
export const useSyncProfile = () => {
  const { data } = useMyProfile();

  useEffect(() => {
    if (!data) return;

    useStore.getState().updateProfile({
      name: data.name,
      username: data.username,
      description: data.description ?? "",
      ...(data.avatar ? { avatar: data.avatar } : {})
    });
  }, [data]);
};
