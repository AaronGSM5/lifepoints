import useStore from "@/store/useStore";

import { queryClient } from "./queryClient";
import { resetRunSync } from "../runs/runsSync";

// Lokale Session-Daten verwerfen. Gilt für jeden Logout-Weg: Abmelden in den Einstellungen,
// abgelaufene Session (401), ungültige Session beim App-Start und gelöschtes Konto.
// Query-Cache und alle Kontodaten im Store werden verworfen, damit die nächste Session nichts vom alten Konto anzeigt.
export const clearLocalSession = () => {
  queryClient.clear();
  resetRunSync(queryClient);
  useStore.getState().logout();
};
