import { settingsSections } from "@/constants/SettingsConfig";

export const createUISlice = (set) => ({
  hydrationFailed: false,
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  settings: settingsSections,
  // Fehlgeschlagener Start eines Tasks ({ title }): Hinweis im Tasks-Screen, nicht gespeichert
  trackError: null,

  setHasCompletedOnboarding: (value) => set({ hasCompletedOnboarding: value }),
  setTrackError: (trackError) => set({ trackError }),
  // Wer eingeloggt ist, braucht kein Onboarding mehr (auch nach Logout oder auf neuem Gerät)
  login: () => set({ isAuthenticated: true, hasCompletedOnboarding: true })
});