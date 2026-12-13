import { settingsSections } from "@/constants/SettingsConfig";

export const createUISlice = (set) => ({
  hydrationFailed: false,
  // Konto-Status (nicht Gerät): neues Konto, das die Einführung nach dem ersten Login noch nicht gesehen hat.
  // Quelle ist users.onboardingCompletedAt im Backend, gesetzt über startLocalSession() (api/client/session.js).
  needsOnboarding: false,
  isAuthenticated: false,
  settings: settingsSections,
  // Fehlgeschlagener Start eines Tasks ({ title }): Hinweis im Tasks-Screen, nicht gespeichert
  trackError: null,

  setNeedsOnboarding: (value) => set({ needsOnboarding: value }),
  setTrackError: (trackError) => set({ trackError }),
  // Aufruf nur über startLocalSession(user): leitet needsOnboarding aus dem Konto ab
  login: ({ needsOnboarding = false } = {}) => set({ isAuthenticated: true, needsOnboarding })
});
