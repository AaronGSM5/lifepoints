import React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";

import { runsKeys } from "@/api/runs/runsOptions";
import { useTaskActions } from "@/hooks/useTaskActions";
import useStore from "@/store/useStore";

const mockStartRun = jest.fn();
const mockCompleteRun = jest.fn();

jest.mock("@/api/runs/useRunMutations", () => ({
  useStartRun: () => ({ mutate: mockStartRun }),
  useCompleteRun: () => ({ mutate: mockCompleteRun })
}));

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  return { __esModule: true, default: create(() => ({ notifyQuestSystem: jest.fn() })) };
});

// Form von mapTask (GET /tasks)
const serverTask = {
  id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
  title: "Bed Boost",
  category: ["home"],
  icon: "bed",
  lifepoints: 10,
  lp: 10
};
// Form von mapActiveRun (GET /runs?status=active)
const activeRun = { id: serverTask.id, runId: "run-1", title: "Bed Boost", icon: "bed", category: "home" };

describe("useTaskActions", () => {
  let queryClient;
  let wrapper;

  const activeRuns = () => queryClient.getQueryData(runsKeys.active);
  const renderActions = () => renderHook(() => useTaskActions(), { wrapper });

  beforeEach(() => {
    jest.clearAllMocks();
    mockStartRun.mockReset();
    mockCompleteRun.mockReset();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    jest.spyOn(queryClient, "invalidateQueries").mockResolvedValue();
    queryClient.setQueryData(runsKeys.active, []);
    wrapper = ({ children }) => React.createElement(QueryClientProvider, { client: queryClient }, children);
  });

  afterEach(() => {
    queryClient.clear();
  });

  // Deckt ab: Tracken zeigt den Task sofort im Today-Tab und startet den Durchlauf im Backend
  it("adds the task to the active runs right away and starts a run", async () => {
    const { result } = await renderActions();

    await act(() => result.current.trackTask(serverTask));

    expect(activeRuns()).toEqual([expect.objectContaining({ id: serverTask.id, title: "Bed Boost", runId: null })]);
    expect(mockStartRun).toHaveBeenCalledWith({ taskId: serverTask.id }, expect.any(Object));
  });

  it("does not track a task twice", async () => {
    queryClient.setQueryData(runsKeys.active, [activeRun]);
    const { result } = await renderActions();

    await act(() => result.current.trackTask(serverTask));

    expect(activeRuns()).toHaveLength(1);
    expect(mockStartRun).not.toHaveBeenCalled();
  });

  it("removes the task again when starting fails", async () => {
    mockStartRun.mockImplementation((_vars, { onError }) => onError({ status: 500, code: "internal_error" }));
    const { result } = await renderActions();

    await act(() => result.current.trackTask(serverTask));

    expect(activeRuns()).toEqual([]);
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: runsKeys.active });
  });

  // Läuft schon im Backend (z. B. von einem anderen Gerät): Eintrag bleibt, Nachladen holt die Run-ID
  it("keeps the task and reloads when it is already active on the server", async () => {
    mockStartRun.mockImplementation((_vars, { onError }) => onError({ status: 409, code: "task_already_active" }));
    const { result } = await renderActions();

    await act(() => result.current.trackTask(serverTask));

    expect(activeRuns()).toHaveLength(1);
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({ queryKey: runsKeys.active });
  });

  it("completes the active run by its id and removes it from Today", async () => {
    queryClient.setQueryData(runsKeys.active, [activeRun]);
    const { result } = await renderActions();

    let completed;
    await act(() => {
      completed = result.current.completeTask(serverTask.id);
    });

    expect(completed).toMatchObject({ id: serverTask.id, title: "Bed Boost", completionRef: expect.any(String) });
    expect(mockCompleteRun).toHaveBeenCalledWith(
      { runId: "run-1", completionRef: completed.completionRef },
      expect.any(Object)
    );
    expect(activeRuns()).toEqual([]);
    expect(useStore.getState().notifyQuestSystem).toHaveBeenCalledWith("TASK_COMPLETED", { category: "home" });
  });

  it("creates a completed run for insta-tracked tasks", async () => {
    const { result } = await renderActions();

    await act(() => {
      result.current.completeTask(serverTask);
    });

    expect(mockStartRun).toHaveBeenCalledWith(
      { taskId: serverTask.id, complete: true, completionRef: expect.any(String) },
      expect.any(Object)
    );
    expect(mockCompleteRun).not.toHaveBeenCalled();
  });

  // Start noch unterwegs (noch keine Run-ID): der Server schließt den aktiven Durchlauf ab
  it("insta-completes when the run id is not known yet", async () => {
    queryClient.setQueryData(runsKeys.active, [{ ...activeRun, runId: null }]);
    const { result } = await renderActions();

    await act(() => {
      result.current.completeTask(serverTask.id);
    });

    expect(mockCompleteRun).not.toHaveBeenCalled();
    expect(mockStartRun).toHaveBeenCalledWith(expect.objectContaining({ complete: true }), expect.any(Object));
  });

  it("falls back to insta-complete with the same ref when the stored run is gone", async () => {
    queryClient.setQueryData(runsKeys.active, [activeRun]);
    mockCompleteRun.mockImplementation((_vars, { onError }) => onError({ status: 404, code: "run_not_found" }));
    const { result } = await renderActions();

    let completed;
    await act(() => {
      completed = result.current.completeTask(serverTask.id);
    });

    expect(mockStartRun).toHaveBeenLastCalledWith(
      { taskId: serverTask.id, complete: true, completionRef: completed.completionRef },
      expect.any(Object)
    );
  });

  it("returns null for unknown ids and ids that are no UUID", async () => {
    const { result } = await renderActions();

    let unknown;
    let local;
    await act(() => {
      unknown = result.current.completeTask("0190a5c4-0000-7c3a-9b2e-1f2a3b4c5d6e");
      local = result.current.completeTask(1);
    });
    await act(() => result.current.trackTask({ id: 1, title: "Old Mock Task" }));

    expect(unknown).toBeNull();
    expect(local).toBeNull();
    expect(mockStartRun).not.toHaveBeenCalled();
    expect(mockCompleteRun).not.toHaveBeenCalled();
  });
});
