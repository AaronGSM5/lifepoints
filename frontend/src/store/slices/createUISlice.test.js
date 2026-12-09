import { createStore } from "zustand/vanilla";

import { createUISlice } from "./createUISlice";

jest.mock("@/constants/SettingsConfig", () => ({
  settingsSections: [{ title: "General", data: ["item1"] }]
}));

describe("createUISlice", () => {
  let store;
  let mockAddLp;

  beforeEach(() => {
    mockAddLp = jest.fn();

    store = createStore((set, get) => ({
      ...createUISlice(set, get),
      tutorialSteps: [
        { id: "step_1", completed: false, reward: 50 },
        { id: "step_2", completed: true, reward: 20 }
      ],
      addLp: mockAddLp
    }));
  });

  it("should initialize with default UI data", () => {
    const state = store.getState()

    expect(state.hasCompletedOnboarding).toBeFalsy()
    expect(state.isAuthenticated).toBeFalsy()
  });

  // Deckt ab: isAppReady/setAppReady sind entfernt (niemand liest den Wert, Splash hängt nur an isReady im Root-Layout)
  // Ablauf: Anfangszustand des Slices auf die beiden Schlüssel prüfen
  it("has no app readiness flag anymore", () => {
    const state = store.getState()

    expect(state).not.toHaveProperty("isAppReady")
    expect(state).not.toHaveProperty("setAppReady")
  });

  it("should update onboarding status via setHasCompletedOnboarding", () => {
    expect(store.getState().hasCompletedOnboarding).toBeFalsy()

    store.getState().setHasCompletedOnboarding(true)

    expect(store.getState().hasCompletedOnboarding).toBeTruthy()
  });

  it("should set isAuthenticated to true on login", () => {
    store.getState().login()

    expect(store.getState().isAuthenticated).toBeTruthy()
  });

  it("should mark onboarding as completed on login", () => {
    expect(store.getState().hasCompletedOnboarding).toBeFalsy()

    store.getState().login()

    expect(store.getState().hasCompletedOnboarding).toBeTruthy()
  });

  it("should set isAuthenticated to false on logout", () => {
    store.getState().logout()

    expect(store.getState().isAuthenticated).toBeFalsy()
  });

  it("should complete a tutorial step and trigger addLp if not already completed", () => {
    store.getState().completeTutorialStep("step_1")

    expect(mockAddLp).toHaveBeenCalledWith(50)

    expect(store.getState().tutorialSteps[0].completed).toBeTruthy()
  });

  it("should not trigger addLp or mutate state if the tutorial step is already completed or invalid", () => {
    store.getState().completeTutorialStep("step_2")

    store.getState().completeTutorialStep("not_existent")

    expect(mockAddLp).not.toHaveBeenCalled()
  });

});