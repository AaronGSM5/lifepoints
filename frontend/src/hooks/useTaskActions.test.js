import { act, renderHook } from "@testing-library/react-native";

import { useTaskActions } from "@/hooks/useTaskActions";
import useStore from "@/store/useStore";

const mockStartRun = jest.fn();
const mockCompleteRun = jest.fn();
const mockApiRequest = jest.fn();

jest.mock("@/api/client/api", () => ({
  apiRequest: (...args) => mockApiRequest(...args)
}));

jest.mock("@/api/runs/useRunMutations", () => ({
  useStartRun: () => ({ mutate: mockStartRun }),
  useCompleteRun: () => ({ mutate: mockCompleteRun })
}));

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  const { createDataSlice } = require("@/store/slices/createDataSlice");

  return {
    __esModule: true,
    default: create((set, get) => ({
      ...createDataSlice(set, get),
      addLp: jest.fn(),
      addExperience: jest.fn(),
      notifyQuestSystem: jest.fn()
    }))
  };
});

const serverTask = { id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e", title: "Bed Boost", category: ["home"], lifepoints: 10 };

describe("useTaskActions", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    // Implementierungen aus vorherigen Tests nicht mitschleppen
    mockStartRun.mockReset();
    mockCompleteRun.mockReset();
    mockApiRequest.mockReset();
    await act(() => useStore.setState({ activeTaskIds: [], trackedTasks: {}, completedTaskIds: [], activities: [] }));
  });

  it("starts a run for backend tasks and remembers its id", async () => {
    mockStartRun.mockImplementation((_vars, { onSuccess }) => onSuccess({ run: { id: "run-1" } }));
    const { result } = await renderHook(() => useTaskActions());

    await act(() => result.current.trackTask(serverTask));

    expect(mockStartRun).toHaveBeenCalledWith({ taskId: serverTask.id }, expect.any(Object));
    expect(useStore.getState().trackedTasks[serverTask.id].runId).toBe("run-1");
  });

  it("completes the started run", async () => {
    mockStartRun.mockImplementation((_vars, { onSuccess }) => onSuccess({ run: { id: "run-1" } }));
    const { result } = await renderHook(() => useTaskActions());
    await act(() => result.current.trackTask(serverTask));

    let completed;
    await act(() => {
      completed = result.current.completeTask(serverTask.id);
    });

    expect(completed.title).toBe("Bed Boost");
    expect(mockCompleteRun).toHaveBeenCalledWith({ runId: "run-1" }, expect.any(Object));
  });

  it("creates a completed run for insta-tracked backend tasks", async () => {
    const { result } = await renderHook(() => useTaskActions());

    await act(() => {
      result.current.completeTask(serverTask);
    });

    expect(mockStartRun).toHaveBeenCalledWith({ taskId: serverTask.id, complete: true }, expect.any(Object));
    expect(mockCompleteRun).not.toHaveBeenCalled();
  });

  it("adopts the already active run when starting returns task_already_active", async () => {
    mockStartRun.mockImplementation((_vars, { onError }) => onError({ status: 409, code: "task_already_active" }));
    mockApiRequest.mockResolvedValue({ data: [{ id: "run-existing" }] });
    const { result } = await renderHook(() => useTaskActions());

    await act(async () => result.current.trackTask(serverTask));

    expect(mockApiRequest).toHaveBeenCalledWith(expect.stringContaining(`taskId=${serverTask.id}`));
    expect(useStore.getState().trackedTasks[serverTask.id].runId).toBe("run-existing");
  });

  it("falls back to insta-complete when the stored run is gone", async () => {
    mockStartRun.mockImplementationOnce((_vars, { onSuccess }) => onSuccess({ run: { id: "run-1" } }));
    mockCompleteRun.mockImplementation((_vars, { onError }) => onError({ status: 404, code: "run_not_found" }));
    const { result } = await renderHook(() => useTaskActions());
    await act(() => result.current.trackTask(serverTask));

    await act(() => {
      result.current.completeTask(serverTask.id);
    });

    expect(mockStartRun).toHaveBeenLastCalledWith({ taskId: serverTask.id, complete: true }, expect.any(Object));
  });

  // Schutz für Einträge ohne UUID (z. B. alte Daten aus dem entfernten Mock-Katalog)
  it("does not call the backend for task ids that are no UUID", async () => {
    const { result } = await renderHook(() => useTaskActions());

    await act(() => result.current.trackTask(1));
    await act(() => {
      result.current.completeTask(1);
    });

    expect(mockStartRun).not.toHaveBeenCalled();
    expect(mockCompleteRun).not.toHaveBeenCalled();
  });
});
