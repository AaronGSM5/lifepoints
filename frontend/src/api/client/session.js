import useStore from "@/store/useStore";

import { queryClient } from "./queryClient";
import { resetRunSync } from "../runs/runsSync";

// Lokale Session starten mit dem User aus better-auth (Login oder getSession beim App-Start).
// onboardingCompletedAt === null: neues Konto, die App zeigt einmal das Onboarding. Fehlt das Feld (undefined),
// gilt das Onboarding als erledigt, damit bestehende Nutzer nie hineinrutschen.
export const startLocalSession = (user) => {
  useStore.getState().login({ needsOnboarding: user?.onboardingCompletedAt === null });
};

// Lokale Session-Daten verwerfen. Gilt für jeden Logout-Weg: Abmelden in den Einstellungen,
// abgelaufene Session (401), ungültige Session beim App-Start und gelöschtes Konto.
// Query-Cache und alle Kontodaten im Store werden verworfen, damit die nächste Session nichts vom alten Konto anzeigt.
export const clearLocalSession = () => {
  queryClient.clear();
  resetRunSync(queryClient);
  useStore.getState().logout();
};
