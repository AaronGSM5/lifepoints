import React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { profileKeys } from "./profileOptions";
import { useCompleteOnboarding } from "./useCompleteOnboarding";

const mockApiRequest = jest.fn();
jest.mock("@/api/client/api", () => ({
  apiRequest: (...args) => mockApiRequest(...args)
}));

const progress = { lifepoints: 0, totalEarnedLifepoints: 0, level: 1, currentXp: 0, nextLevelXp: 1000, streak: 0 };
const meDto = {
  id: "user-1",
  email: "mira@example.com",
  name: "Mira",
  username: "mira",
  image: null,
  bio: "",
  onboardingCompletedAt: "2026-12-01T10:00:00.000Z",
  progress,
  counts: { followers: 0, following: 0, posts: 0, completedTasks: 0 }
};

describe("useCompleteOnboarding", () => {
  let queryClient;
  let wrapper;

  beforeEach(() => {
    mockApiRequest.mockReset();
    jest.spyOn(console, "error").mockImplementation(() => {});
    // gcTime Infinity: keine Aufräum-Timer, die Jest nach den Tests offen halten
    queryClient = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } }
    });
    wrapper = ({ children }) => React.createElement(QueryClientProvider, { client: queryClient }, children);
  });

  afterEach(() => {
    queryClient.clear();
    console.error.mockRestore();
  });

  // Deckt ab: POST /me/onboarding mit leerem JSON-Body, Antwort landet als Profil im Cache von GET /me
  it("saves the completion and updates the profile cache", async () => {
    mockApiRequest.mockResolvedValueOnce(meDto);
    const { result } = await renderHook(() => useCompleteOnboarding(), { wrapper });

    await act(() => result.current.mutateAsync());
    // Auf den gemeldeten Status warten: TanStack benachrichtigt den Hook verzögert, sonst kommt das Update nach dem Test
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockApiRequest).toHaveBeenCalledWith("/me/onboarding", { method: "POST", body: "{}" });
    expect(queryClient.getQueryData(profileKeys.me)).toMatchObject({ id: "user-1", username: "mira", level: 1 });
  });

  // Deckt ab: 4xx wird nicht wiederholt, der Fehler wird geloggt und der Cache bleibt unverändert
  it("does not retry a client error and leaves the cache alone", async () => {
    mockApiRequest.mockRejectedValue(Object.assign(new Error("API error: 404"), { status: 404 }));
    const { result } = await renderHook(() => useCompleteOnboarding(), { wrapper });

    await act(() => result.current.mutateAsync().catch(() => {}));
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(mockApiRequest).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(profileKeys.me)).toBeUndefined();
    expect(console.error).toHaveBeenCalledWith("Onboarding-Abschluss nicht gespeichert:", expect.any(Error));
  });
});
