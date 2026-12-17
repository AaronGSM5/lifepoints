import { usePathname } from "expo-router";

import { useMyProfile } from "@/api/profile/useMyProfile";
import LevelUpModal from "@/components/LevelUpModal";
import useStore from "@/store/useStore";

// Erfolgsscreen nach einem Task-Abschluss: das Level-Up wartet, bis er geschlossen ist
const DEFERRING_PATHNAMES = ["/task-completed"];

// Level-Up-Fenster für alle eingeloggten Screens (Root-Layout, nur im App-Guard: liest GET /me).
// useRunMutations und useClaimQuest setzen showLevelUpModal; das Fenster erscheint dort, wo man aufsteigt.
export default function LevelUpHost() {
  const pathname = usePathname();
  const showLevelUpModal = useStore((state) => state.showLevelUpModal);
  const setShowLevelUpModal = useStore((state) => state.setShowLevelUpModal);
  // Neues Level aus der Belohnung des Servers (useRunMutations/useClaimQuest schreiben sie in den GET /me-Cache)
  const { data: myProfile } = useMyProfile();

  const isDeferred = DEFERRING_PATHNAMES.includes(pathname);

  return (
    <LevelUpModal
      visible={showLevelUpModal && !isDeferred}
      level={myProfile?.level}
      onTransitionEnd={() => setShowLevelUpModal(false)}
    />
  );
}
