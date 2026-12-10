import {
  createActiveRunsQueryOptions,
  createJournalQueryOptions,
  createTaskHistoryQueryOptions,
  runsKeys
} from "./runsOptions";

const mockApiRequest = jest.fn();
jest.mock("@/api/client/api", () => ({
  apiRequest: (...args) => mockApiRequest(...args)
}));

const task = { id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e", title: "Bed Boost", icon: "bed", categories: ["selfcare"] };
const doneRun = (id) => ({
  id,
  status: "done",
  startedAt: "2026-12-10T07:00:00.000Z",
  completedAt: "2026-12-10T08:00:00.000Z",
  lifepointsAwarded: 75,
  task
});

describe("runsOptions", () => {
  beforeEach(() => {
    mockApiRequest.mockReset();
  });

  it("loads the active runs", async () => {
    mockApiRequest.mockResolvedValue({ data: [{ ...doneRun("run-1"), status: "active" }] });
    const options = createActiveRunsQueryOptions();

    const runs = await options.queryFn();

    expect(options.queryKey).toEqual(runsKeys.active);
    expect(mockApiRequest).toHaveBeenCalledWith("/runs?status=active&limit=100");
    expect(runs).toEqual([expect.objectContaining({ id: task.id, runId: "run-1" })]);
  });

  // Deckt ab: das Journal lädt seitenweise per Cursor
  it("pages the journal with the cursor from the previous page", async () => {
    const options = createJournalQueryOptions();
    mockApiRequest.mockResolvedValue({
      data: [doneRun("run-1")],
      pagination: { nextCursor: "run-1", hasNextPage: true }
    });

    const firstPage = await options.queryFn({ pageParam: options.initialPageParam });
    expect(mockApiRequest).toHaveBeenLastCalledWith("/runs?status=done&limit=20");
    expect(firstPage.entries).toEqual([expect.objectContaining({ id: "run-1", points: 75 })]);

    const nextCursor = options.getNextPageParam(firstPage);
    expect(nextCursor).toBe("run-1");

    await options.queryFn({ pageParam: nextCursor });
    expect(mockApiRequest).toHaveBeenLastCalledWith("/runs?status=done&limit=20&cursor=run-1");
  });

  it("stops paging on the last page", () => {
    const options = createJournalQueryOptions();

    expect(options.getNextPageParam({ entries: [], pagination: { nextCursor: null, hasNextPage: false } })).toBeUndefined();
  });

  it("loads the history of one task", async () => {
    mockApiRequest.mockResolvedValue({ data: [doneRun("run-1")] });
    const options = createTaskHistoryQueryOptions(task.id);

    await options.queryFn();

    expect(options.queryKey).toEqual(runsKeys.taskHistory(task.id));
    expect(mockApiRequest).toHaveBeenCalledWith(`/runs?status=done&taskId=${task.id}&limit=50`);
  });
});
