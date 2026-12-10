import React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";

import { useTaskActions } from "@/hooks/useTaskActions";
import useStore from "@/store/useStore";

// Mit echtem TanStack Query (nicht gemockt): Das Task-Detail ruft completeTask/trackTask auf und wird sofort
// abgebaut (router.replace/back). Die Folgeschritte müssen trotzdem laufen.
const mockApiRequest = jest.fn();
jest.mock("@/api/client/api", () => ({
  apiRequest: (...args) => mockApiRequest(...args)
}));
jest.mock("@/utils/haptics", () => ({ triggerHaptic: jest.fn() }));

const serverTask = { id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e", title: "Bed Boost", category: ["home"], lifepoints: 10 };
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

describe("useTaskActions after the screen is gone", () => {
  let queryClient;
  let wrapper;

  beforeEach(async () => {
    mockApiRequest.mockReset();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } }
    });
    jest.spyOn(queryClient, "invalidateQueries").mockResolvedValue();
    wrapper = ({ children }) => React.createElement(QueryClientProvider, { client: queryClient }, children);
    await act(() => useStore.setState({ activeTaskIds: [], trackedTasks: {}, completedTaskIds: [], activities: [] }));
  });

  afterEach(() => {
    queryClient.clear();
  });

  it("falls back to insta-complete when the stored run is gone", async () => {
    await act(() =>
      useStore.setState({
        activeTaskIds: [serverTask.id],
        trackedTasks: { [serverTask.id]: { id: serverTask.id, title: serverTask.title, lp: 10, runId: "run-old" } }
      })
    );
    const completeRequest = deferred();
    mockApiRequest.mockReturnValueOnce(completeRequest.promise).mockResolvedValueOnce({ run: { id: "run-new" } });
    const { result, unmount } = await renderHook(() => useTaskActions(), { wrapper });

    await act(async () => {
      result.current.completeTask(serverTask.id);
    });
    await act(async () => unmount());
    await act(async () => {
      completeRequest.reject(apiError(404, "run_not_found"));
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(mockApiRequest).toHaveBeenCalledTimes(2);
    expect(mockApiRequest).toHaveBeenLastCalledWith(
      "/runs",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ taskId: serverTask.id, complete: true }) })
    );
  });

  it("remembers the run id of a started task", async () => {
    const startRequest = deferred();
    mockApiRequest.mockReturnValueOnce(startRequest.promise);
    const { result, unmount } = await renderHook(() => useTaskActions(), { wrapper });

    await act(async () => result.current.trackTask(serverTask));
    await act(async () => unmount());
    await act(async () => {
      startRequest.resolve({ run: { id: "run-late" } });
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(useStore.getState().trackedTasks[serverTask.id].runId).toBe("run-late");
  });
});
