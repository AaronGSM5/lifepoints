import React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";

import { profileKeys } from "@/api/profile/profileOptions";
import { questsKeys } from "@/api/quests/questsOptions";
import { runsKeys } from "@/api/runs/runsOptions";
import { getRunSync } from "@/api/runs/runsSync";
import { useCompleteRun, useStartRun } from "@/api/runs/useRunMutations";
import useStore from "@/store/useStore";
import { triggerHaptic } from "@/utils/haptics";

const mockApiRequest = jest.fn();
jest.mock("@/api/client/api", () => ({
  apiRequest: (...args) => mockApiRequest(...args)
}));

jest.mock("@/utils/haptics", () => ({ triggerHaptic: jest.fn() }));

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  return {
    __esModule: true,
    default: create((set) => ({
      showLevelUpModal: false,
      setShowLevelUpModal: (visible) => set({ showLevelUpModal: visible })
    }))
  };
});

const progress = { lifepoints: 175, totalEarnedLifepoints: 175, level: 2, currentXp: 25, nextLevelXp: 200, streak: 1 };
const runResult = (leveledUp) => ({
  run: { id: "run-1" },
  reward: { lifepoints: 75, breakdown: {}, leveledUp, progress }
});

// Mutation ausführen und warten, bis TanStack den Status gemeldet hat (notifyManager nutzt setTimeout)
const mutateAndSettle = (result, variables) =>
  act(async () => {
    await result.current.mutateAsync(variables);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

describe("useRunMutations", () => {
  let queryClient;
  let wrapper;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockApiRequest.mockReset();
    await act(() => useStore.setState({ showLevelUpModal: false }));
    // gcTime Infinity: keine Aufräum-Timer, die Jest nach den Tests offen halten
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } }
    });
    // Profil aus GET /me im Cache (Stand vor dem Abschluss); kein Refetch im Test
    queryClient.setQueryData(profileKeys.me, {
      name: "Tester",
      level: 1,
      profileXp: 900,
      maxXp: 1000,
      lifepoints: 100
    });
    jest.spyOn(queryClient, "invalidateQueries").mockResolvedValue();
    wrapper = ({ children }) => React.createElement(QueryClientProvider, { client: queryClient }, children);
  });

  afterEach(() => {
    queryClient.clear();
  });

  // Deckt ab: LP, Level und XP kommen aus der Antwort des Servers, nicht aus einer lokalen Rechnung
  it("writes the progress of the reward into the GET /me cache", async () => {
    mockApiRequest.mockResolvedValue(runResult(false));
    const { result } = await renderHook(() => useStartRun(), { wrapper });

    await mutateAndSettle(result, { taskId: "task-1", complete: true });

    expect(mockApiRequest).toHaveBeenCalledWith("/runs", {
      method: "POST",
      body: JSON.stringify({ taskId: "task-1", complete: true })
    });
    expect(queryClient.getQueryData(profileKeys.me)).toEqual({
      name: "Tester",
      level: 2,
      profileXp: 25,
      maxXp: 200,
      lifepoints: 175,
      totalEarnedLifepoints: 175,
      streak: 1
    });
    expect(useStore.getState().showLevelUpModal).toBe(false);
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: profileKeys.me });
  });

  it("opens the level-up modal when the server reports a level up", async () => {
    mockApiRequest.mockResolvedValue(runResult(true));
    const { result } = await renderHook(() => useCompleteRun(), { wrapper });

    await mutateAndSettle(result, { runId: "run-1" });

    expect(mockApiRequest).toHaveBeenCalledWith("/runs/run-1/complete", expect.objectContaining({ method: "POST" }));
    expect(useStore.getState().showLevelUpModal).toBe(true);
    expect(triggerHaptic).toHaveBeenCalledWith("success");
  });

  // Deckt ab: der Quest-Fortschritt kommt vom Server und wird nach jedem Abschluss neu geladen
  it.each([
    ["useStartRun with complete", () => useStartRun(), { taskId: "task-1", complete: true }],
    ["useCompleteRun", () => useCompleteRun(), { runId: "run-1" }]
  ])("reloads the quests after a completion (%s)", async (_name, useHook, variables) => {
    mockApiRequest.mockResolvedValue(runResult(false));
    const { result } = await renderHook(useHook, { wrapper });

    await act(() => result.current.mutateAsync(variables));

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: questsKeys.all });
  });

  // Starten ohne Abschluss: keine Belohnung, nichts am Fortschritt ändern
  it("keeps the cached progress when the run has no reward", async () => {
    mockApiRequest.mockResolvedValue({ run: { id: "run-1" }, reward: null });
    const { result } = await renderHook(() => useStartRun(), { wrapper });

    await mutateAndSettle(result, { taskId: "task-1" });

    expect(queryClient.getQueryData(profileKeys.me)).toMatchObject({ level: 1, lifepoints: 100 });
    expect(useStore.getState().showLevelUpModal).toBe(false);
    expect(queryClient.invalidateQueries).not.toHaveBeenCalledWith({ queryKey: questsKeys.all });
  });

  // Deckt ab: nach dem Start steht die Run-ID sofort im Today-Tab, ohne GET /runs (das könnte einen Task
  // zurückbringen, dessen Abschluss gerade unterwegs ist)
  it("writes the run id of a started run into Today without reloading", async () => {
    queryClient.setQueryData(runsKeys.active, [{ id: "task-1", runId: null, title: "Bed Boost" }]);
    mockApiRequest.mockResolvedValue({ run: { id: "run-1", taskId: "task-1" }, reward: null });
    const { result } = await renderHook(() => useStartRun(), { wrapper });

    await mutateAndSettle(result, { taskId: "task-1" });

    expect(queryClient.getQueryData(runsKeys.active)).toEqual([{ id: "task-1", runId: "run-1", title: "Bed Boost" }]);
    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
  });

  // Eintrag fehlt (z. B. ein Nachladen kam vor dem Start an): Today vom Server holen
  it("reloads the active runs when the started task is not in Today", async () => {
    queryClient.setQueryData(runsKeys.active, []);
    mockApiRequest.mockResolvedValue({ run: { id: "run-1", taskId: "task-1" }, reward: null });
    const { result } = await renderHook(() => useStartRun(), { wrapper });

    await mutateAndSettle(result, { taskId: "task-1" });

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: runsKeys.active });
  });

  // Abschluss unterwegs: der Task bleibt aus Today draußen, die Antwort auf den Abschluss lädt nach
  it("does not reload while the task is being completed", async () => {
    queryClient.setQueryData(runsKeys.active, []);
    getRunSync(queryClient).completing.add("task-1");
    mockApiRequest.mockResolvedValue({ run: { id: "run-1", taskId: "task-1" }, reward: null });
    const { result } = await renderHook(() => useStartRun(), { wrapper });

    await mutateAndSettle(result, { taskId: "task-1" });

    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(runsKeys.active)).toEqual([]);
  });

  // Abschluss (Insta-Track): Journal, Historie und Today neu laden
  it("reloads all runs after a completion", async () => {
    mockApiRequest.mockResolvedValue(runResult(false));
    const { result } = await renderHook(() => useStartRun(), { wrapper });

    await mutateAndSettle(result, { taskId: "task-1", complete: true });

    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: runsKeys.all });
  });
});
