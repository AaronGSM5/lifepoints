import { settingsSections } from "@/constants/SettingsConfig";

export const createUISlice = (set) => ({
  hydrationFailed: false,
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  settings: settingsSections,

  setHasCompletedOnboarding: (value) => set({ hasCompletedOnboarding: value }),
  // Wer eingeloggt ist, braucht kein Onboarding mehr (auch nach Logout oder auf neuem Gerät)
  login: () => set({ isAuthenticated: true, hasCompletedOnboarding: true })
});