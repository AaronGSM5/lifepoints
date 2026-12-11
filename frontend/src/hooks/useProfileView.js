import { useMemo } from "react";

import { isAvatarProcessing } from "@/api/profile/profileOptions";
import { useAvatarUpload } from "@/api/profile/useAvatarUpload";
import { useMyProfile } from "@/api/profile/useMyProfile";
import useStore from "@/store/useStore";

// Stammdaten (Name, Benutzername, Bio, Avatar) und Fortschritt (Level, XP, LP) kommen aus GET /me.
// Das Journal kommt aus GET /runs?status=done (useJournal).

export const useProfileView = () => {
  const { data: apiProfile, isLoading, isError } = useMyProfile();
  const avatarUpload = useAvatarUpload();
  const localProfile = useStore((state) => state.profile);

  const profileData = useMemo(() => {
    const base = apiProfile || {};
    // Stammdaten: Backend zuerst; ohne Verbindung die zuletzt synchronisierten Werte (useSyncProfile)
    const pick = (key) => base[key] || localProfile?.[key];
    // Profilbild: Mit GET /me gilt nur das Backend, auch null (dann die Initiale). Ein gerade gespeichertes Bild
    // erscheint als Vorschau, bis der worker es verarbeitet hat.
    const backendAvatar = apiProfile ? (apiProfile.avatar ?? null) : (localProfile?.avatar ?? null);
    const avatar = isAvatarProcessing(avatarUpload, apiProfile) ? avatarUpload.uri : backendAvatar;

    return {
      ...base,
      name: pick("name"),
      username: pick("username"),
      avatar,
      description: pick("description"),
      activeFrame: localProfile?.activeFrame,
      activeStatusBadge: localProfile?.activeStatusBadge
    };
  }, [apiProfile, avatarUpload, localProfile]);

  return {
    data: profileData,
    // Ohne GET /me gibt es keinen Fortschritt: so lange laden statt Level 1 / 0 XP zu zeigen
    isLoading: !apiProfile && isLoading,
    isError: !apiProfile && isError
  };
};
