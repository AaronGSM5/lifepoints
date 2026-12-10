import { createStore } from "zustand/vanilla";

import { createDataSlice } from "./createDataSlice";

// Form von mapTask (GET /tasks)
const apiTask = {
  id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
  title: "Morning Hydration",
  description: "Drink water",
  lifepoints: 10,
  lp: 10,
  category: ["Health", "Morning Routine"],
  icon: "water"
};

describe("createDataSlice", () => {
  let store;
  let mockNotifyQuestSystem;

  beforeEach(() => {
    mockNotifyQuestSystem = jest.fn();

    store = createStore((set, get) => ({
      ...createDataSlice(set, get),
      notifyQuestSystem: mockNotifyQuestSystem
    }));
  });

  it("should initialize with default data", () => {
    const state = store.getState();

    expect(state.activities).toEqual([]);
    expect(state.activeTaskIds).toEqual([]);
    expect(state.completedTaskIds).toEqual([]);
  });

  it("should track an API task object and keep a normalized snapshot", () => {
    store.getState().trackTask(apiTask);

    expect(store.getState().activeTaskIds).toEqual([apiTask.id]);
    expect(store.getState().trackedTasks[apiTask.id]).toMatchObject({
      id: apiTask.id,
      title: "Morning Hydration",
      lp: 10,
      category: "Health"
    });
  });

  it("should not add duplicate tasks when tracking by object or by id", () => {
    store.getState().trackTask(apiTask);
    store.getState().trackTask(apiTask);
    store.getState().trackTask(apiTask.id);

    expect(store.getState().activeTaskIds).toEqual([apiTask.id]);
  });

  // Deckt ab: ohne lokalen Katalog gibt es zu einer unbekannten ID keinen Task
  it("should not track an unknown task id", () => {
    store.getState().trackTask("1");

    expect(store.getState().trackedTasks).toEqual({});
  });

  it("should cancel a task and remove its snapshot", () => {
    store.getState().trackTask(apiTask);
    store.getState().cancelTask(apiTask.id);

    expect(store.getState().activeTaskIds).toEqual([]);
    expect(store.getState().trackedTasks).toEqual({});
  });

  // Deckt ab: LP, XP und Level vergibt der Server; der Store vermerkt nur Activity und Quest-Fortschritt
  it("should complete a tracked task by ID without awarding local LP or XP", () => {
    store.getState().trackTask(apiTask);
    const completed = store.getState().completeTask(apiTask.id);

    expect(completed).toMatchObject({ id: apiTask.id, lp: 10 });
    expect(store.getState().activeTaskIds).toEqual([]);
    expect(store.getState().trackedTasks).toEqual({});
    expect(store.getState().completedTaskIds).toEqual([apiTask.id]);
    expect(store.getState().activities[0]).toMatchObject({ taskId: apiTask.id, points: 10 });
    expect(store.getState().profile).toBeUndefined();
    expect(mockNotifyQuestSystem).toHaveBeenCalledWith("TASK_COMPLETED", { category: "Health" });
  });

  it("should complete an untracked API task object directly (insta-track)", () => {
    const completed = store.getState().completeTask(apiTask);

    expect(completed?.id).toBe(apiTask.id);
    expect(store.getState().completedTaskIds).toEqual([apiTask.id]);
  });

  it("should return null when completing an unknown task ID", () => {
    expect(store.getState().completeTask("unknown")).toBeNull();
    expect(store.getState().activities).toEqual([]);
    expect(mockNotifyQuestSystem).not.toHaveBeenCalled();
  });

  it("should remember the backend run of a tracked task", () => {
    store.getState().trackTask(apiTask);
    store.getState().setTaskRunId(apiTask.id, "run-1");

    expect(store.getState().trackedTasks[apiTask.id].runId).toBe("run-1");
  });

  it("should ignore run ids for tasks that are not tracked", () => {
    store.getState().setTaskRunId("unknown", "run-1");

    expect(store.getState().trackedTasks).toEqual({});
  });
});
