import { queryClient } from "./queryClient";
import { clearLocalSession } from "./session";

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  return {
    __esModule: true,
    default: create((set) => ({
      isAuthenticated: true,
      profile: { name: "Mira", username: "mira.lp" },
      logout: jest.fn(() => set({ isAuthenticated: false })),
      clearProfileIdentity: jest.fn(() => set((s) => ({ profile: { ...s.profile, name: "", username: "" } })))
    }))
  };
});

const useStore = require("@/store/useStore").default;

describe("clearLocalSession", () => {
  it("clears the query cache, the profile identity and the login state", () => {
    queryClient.setQueryData(["profile", "me"], { username: "mira.lp" });
    queryClient.setQueryData(["runs"], [{ id: "run-1" }]);

    clearLocalSession();

    expect(queryClient.getQueryData(["profile", "me"])).toBeUndefined();
    expect(queryClient.getQueryData(["runs"])).toBeUndefined();
    expect(useStore.getState().clearProfileIdentity).toHaveBeenCalled();
    expect(useStore.getState().isAuthenticated).toBe(false);
  });
});
