import React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";

import { runsKeys } from "@/api/runs/runsOptions";
import { useTaskActions } from "@/hooks/useTaskActions";

// Mit echtem TanStack Query (nicht gemockt): Das Task-Detail ruft completeTask/trackTask auf und wird sofort
// abgebaut (router.replace/back). Die Folgeschritte müssen trotzdem laufen.
const mockApiRequest = jest.fn();
jest.mock("@/api/client/api", () => ({
  apiRequest: (...args) => mockApiRequest(...args)
}));
jest.mock("@/utils/haptics", () => ({ triggerHaptic: jest.fn() }));
jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  return {
    __esModule: true,
    default: create(() => ({ setShowLevelUpModal: jest.fn(), setTrackError: jest.fn() }))
  };
});

const serverTask = {
  id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
  title: "Bed Boost",
  category: ["home"],
  lifepoints: 10
};
// Form von mapActiveRun (GET /runs?status=active) mit einer inzwischen ungültigen Run-ID
const staleRun = { id: serverTask.id, runId: "run-old", title: "Bed Boost", category: "home" };
const apiError = (status, code) => Object.assign(new Error(code), { status, code });
const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};
// TanStack meldet Ergebnisse über notifyManager (setTimeout): kurz warten, bis alle Folgeschritte gelaufen sind
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("useTaskActions after the screen is gone", () => {
  let queryClient;
  let wrapper;

  beforeEach(() => {
    mockApiRequest.mockReset();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } }
    });
    jest.spyOn(queryClient, "invalidateQueries").mockResolvedValue();
    queryClient.setQueryData(runsKeys.active, []);
    wrapper = ({ children }) => React.createElement(QueryClientProvider, { client: queryClient }, children);
  });

  afterEach(() => {
    queryClient.clear();
  });

  it("falls back to insta-complete when the stored run is gone", async () => {
    queryClient.setQueryData(runsKeys.active, [staleRun]);
    const completeRequest = deferred();
    mockApiRequest.mockReturnValueOnce(completeRequest.promise).mockResolvedValueOnce({ run: { id: "run-new" } });
    const { result, unmount } = await renderHook(() => useTaskActions(), { wrapper });

    await act(async () => {
      result.current.completeTask(serverTask.id);
    });
    await act(async () => unmount());
    await act(async () => {
      completeRequest.reject(apiError(404, "run_not_found"));
      await settle();
    });

    expect(mockApiRequest).toHaveBeenCalledTimes(2);
    expect(mockApiRequest).toHaveBeenLastCalledWith(
      "/runs",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ taskId: serverTask.id, complete: true }) })
    );
  });

  // Deckt ab: Tracken im Task-Detail, sofort Abschließen, Screen weg. Der Abschluss wartet auf den Start und
  // beendet genau diesen Durchlauf; die Antwort auf den Start lädt Today nicht nach (der Task käme sonst zurück).
  it("completes the pending start with its run id after the screen is gone", async () => {
    const startRequest = deferred();
    mockApiRequest
      .mockReturnValueOnce(startRequest.promise)
      .mockResolvedValueOnce({ run: { id: "run-9" }, reward: { lifepoints: 10, leveledUp: false } });
    const { result, unmount } = await renderHook(() => useTaskActions(), { wrapper });

    await act(async () => result.current.trackTask(serverTask));
    await act(async () => {
      result.current.completeTask(serverTask.id);
    });
    await act(async () => unmount());
    await act(async () => {
      startRequest.resolve({ run: { id: "run-9", taskId: serverTask.id }, reward: null });
      await settle();
    });

    expect(mockApiRequest).toHaveBeenCalledTimes(2);
    expect(mockApiRequest).toHaveBeenLastCalledWith(
      "/runs/run-9/complete",
      expect.objectContaining({ method: "POST" })
    );
    expect(queryClient.getQueryData(runsKeys.active)).toEqual([]);
    // Nachgeladen wird erst nach dem Abschluss (runsKeys.all), nicht nach dem Start
    expect(queryClient.invalidateQueries).not.toHaveBeenCalledWith({ queryKey: runsKeys.active });
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: runsKeys.all });
  });

  it("removes the task from Today again when starting fails", async () => {
    // Gewollte Warnung abfangen und prüfen, statt sie in die Testausgabe zu schreiben
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const startRequest = deferred();
    mockApiRequest.mockReturnValueOnce(startRequest.promise);
    const { result, unmount } = await renderHook(() => useTaskActions(), { wrapper });

    await act(async () => result.current.trackTask(serverTask));
    expect(queryClient.getQueryData(runsKeys.active)).toHaveLength(1);

    await act(async () => unmount());
    await act(async () => {
      startRequest.reject(apiError(500, "internal_error"));
      await settle();
    });

    expect(queryClient.getQueryData(runsKeys.active)).toEqual([]);
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: runsKeys.active });
    expect(warnSpy).toHaveBeenCalledWith(
      "Task konnte nicht mit dem Backend synchronisiert werden (starten):",
      "internal_error"
    );
    warnSpy.mockRestore();
  });
});
