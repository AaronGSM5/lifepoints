import { useMemo } from "react";

import { useMyProfile } from "@/api/profile/useMyProfile";
import useStore from "@/store/useStore";

// Stammdaten (Name, Benutzername, Bio, Avatar) und Fortschritt (Level, XP, LP) kommen aus GET /me.
// Das Journal kommt aus GET /runs?status=done (useJournal).

export const useProfileView = () => {
  const { data: apiProfile, isLoading, isError } = useMyProfile();
  const localProfile = useStore((state) => state.profile);

  const profileData = useMemo(() => {
    const base = apiProfile || {};
    // Stammdaten: Backend zuerst; ohne Verbindung die zuletzt synchronisierten Werte (useSyncProfile)
    const pick = (key) => base[key] || localProfile?.[key];

    return {
      ...base,
      name: pick("name"),
      username: pick("username"),
      avatar: pick("avatar"),
      description: pick("description"),
      activeFrame: localProfile?.activeFrame,
      activeStatusBadge: localProfile?.activeStatusBadge
    };
  }, [apiProfile, localProfile]);

  return {
    data: profileData,
    // Ohne GET /me gibt es keinen Fortschritt: so lange laden statt Level 1 / 0 XP zu zeigen
    isLoading: !apiProfile && isLoading,
    isError: !apiProfile && isError
  };
};
