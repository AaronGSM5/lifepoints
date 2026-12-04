import useStore from "@/store/useStore";

import { queryClient } from "./queryClient";

// Lokale Session-Daten verwerfen. Gilt für jeden Logout-Weg: Abmelden in den Einstellungen,
// abgelaufene Session (401), ungültige Session beim App-Start und gelöschtes Konto.
// Der komplette Query-Cache wird geleert, damit die nächste Session nichts vom alten Konto anzeigt.
export const clearLocalSession = () => {
  queryClient.clear();
  const { clearProfileIdentity, logout } = useStore.getState();
  clearProfileIdentity();
  logout();
};
