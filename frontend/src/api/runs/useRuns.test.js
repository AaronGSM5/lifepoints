import React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";

import { useJournal, useTaskHistory } from "./useRuns";

const mockApiRequest = jest.fn();
jest.mock("@/api/client/api", () => ({
  apiRequest: (...args) => mockApiRequest(...args)
}));

const TASK_ID = "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e";
const doneRun = (id, completedAt) => ({
  id,
  status: "done",
  startedAt: "2026-12-10T07:00:00.000Z",
  completedAt,
  lifepointsAwarded: 75,
  task: { id: TASK_ID, title: "Bed Boost", icon: "bed", categories: ["selfcare"] }
});

describe("useRuns", () => {
  let queryClient;
  let wrapper;

  beforeEach(() => {
    mockApiRequest.mockReset();
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    wrapper = ({ children }) => React.createElement(QueryClientProvider, { client: queryClient }, children);
  });

  afterEach(() => {
    queryClient.clear();
  });

  // Deckt ab: das Journal führt alle geladenen Seiten zusammen, neueste Abschlüsse zuerst
  it("merges all journal pages and sorts them by completion time", async () => {
    mockApiRequest
      .mockResolvedValueOnce({
        data: [doneRun("run-2", "2026-12-10T08:00:00.000Z"), doneRun("run-1", "2026-12-10T06:00:00.000Z")],
        pagination: { nextCursor: "run-1", hasNextPage: true }
      })
      .mockResolvedValueOnce({
        data: [doneRun("run-0", "2026-12-10T09:00:00.000Z")],
        pagination: { nextCursor: null, hasNextPage: false }
      });
    const { result } = await renderHook(() => useJournal(), { wrapper });

    await waitFor(() => expect(result.current.entries).toHaveLength(2));
    expect(result.current.hasNextPage).toBe(true);

    await act(() => result.current.fetchNextPage());

    await waitFor(() => expect(result.current.entries).toHaveLength(3));
    expect(result.current.entries.map((entry) => entry.id)).toEqual(["run-0", "run-2", "run-1"]);
    expect(result.current.hasNextPage).toBe(false);
    expect(mockApiRequest).toHaveBeenLastCalledWith("/runs?status=done&limit=20&cursor=run-1");
  });

  it("loads the history of a backend task", async () => {
    mockApiRequest.mockResolvedValue({ data: [doneRun("run-1", "2026-12-10T08:00:00.000Z")] });
    const { result } = await renderHook(() => useTaskHistory(TASK_ID), { wrapper });

    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(mockApiRequest).toHaveBeenCalledWith(`/runs?status=done&taskId=${TASK_ID}&limit=50`);
  });

  // Alte Zahlen-IDs aus dem früheren Mock-Katalog erreichen das Backend nicht
  it("does not request a history for ids that are no UUID", async () => {
    const { result } = await renderHook(() => useTaskHistory("1"), { wrapper });

    expect(result.current.fetchStatus).toBe("idle");
    expect(mockApiRequest).not.toHaveBeenCalled();
  });
});
