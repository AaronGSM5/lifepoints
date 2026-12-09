import { settingsSections } from "@/constants/SettingsConfig";

export const createUISlice = (set, get) => ({
  isAppReady: false,
  hydrationFailed: false,
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  settings: settingsSections,

  setAppReady: (status) => set({ isAppReady: status }),
  setHasCompletedOnboarding: (value) => set({ hasCompletedOnboarding: value }),
  // Wer eingeloggt ist, braucht kein Onboarding mehr (auch nach Logout oder auf neuem Gerät)
  login: () => set({ isAuthenticated: true, hasCompletedOnboarding: true }),
  logout: () => set({ isAuthenticated: false }),

  completeTutorialStep: (stepId) => set((state) => {
    const step = state.tutorialSteps.find(s => s.id === stepId);

    if (!step || step.completed) return state;

    get().addLp(step.reward);

    return {
      tutorialSteps: state.tutorialSteps.map(s =>
        s.id === stepId ? { ...s, completed: true } : s
      )
    };
  }),
});