import { createStore } from "zustand/vanilla";

import { createUISlice } from "./createUISlice";

jest.mock("@/constants/SettingsConfig", () => ({
  settingsSections: [{ title: "General", data: ["item1"] }]
}));

describe("createUISlice", () => {
  let store;

  beforeEach(() => {
    store = createStore((set, get) => ({
      ...createUISlice(set, get)
    }));
  });

  it("should initialize with default UI data", () => {
    const state = store.getState()

    expect(state.hasCompletedOnboarding).toBeFalsy()
    expect(state.isAuthenticated).toBeFalsy()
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
});
