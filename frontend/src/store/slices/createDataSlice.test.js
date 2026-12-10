import { createStore } from "zustand/vanilla";

import { createDataSlice } from "./createDataSlice";

jest.mock("@/constants/TasksCatalog", () => ({
  tasksCatalog: [
    { id: "task_1", title: "Standard Task", description: "Test", category: "health", lp: 50, icon: "heart" }
  ]
}));

jest.mock("@/mocks/FeaturedTasks", () => ({
  recommendedTasks: [
    { id: "task_2", title: "Featured Task", description: "Test", category: "mind", lp: 100, icon: "brain" }
  ]
}));

describe("createDataSlice", () => {
  let store;
  let mockAddLp;
  let mockRemoveLp;

  beforeEach(() => {
    mockAddLp = jest.fn();
    mockRemoveLp = jest.fn();

    store = createStore((set, get) => ({
      ...createDataSlice(set, get),
      addLp: mockAddLp,
      removeLp: mockRemoveLp,
      profile: { profileLp: 1000 }
    }));
  });

  it("should initialize with default data", () => {
    const state = store.getState()

    expect(state.activities).toEqual([])
    expect(state.activeTaskIds).toEqual([])
    expect(state.completedTaskIds).toEqual([])
  });

  it("should track a task by adding it to activeTaskIds", () => {
    store.getState().trackTask("task_1")

    expect(store.getState().activeTaskIds).toEqual(["task_1"])
  });

  it("should not add duplicate tasks to activeTaskIds when tracking", () => {
    store.getState().trackTask("task_1")
    store.getState().trackTask("task_1")

    expect(store.getState().activeTaskIds).toEqual(["task_1"])
  });

  it("should cancel a task by removing it from activeTaskIds", () => {
    store.getState().trackTask("task_1")
    store.getState().cancelTask("task_1")

    expect(store.getState().activeTaskIds).toEqual([])
  });

  it("should complete a task: move it from active to completed, log activity, and award LP", () => {
    store.getState().trackTask("task_1")
    store.getState().completeTask("task_1")

    expect(store.getState().activeTaskIds).toEqual([])
    expect(store.getState().completedTaskIds).toEqual(["task_1"])
    expect(store.getState().activities.length).toBe(1)
    expect(mockAddLp).toHaveBeenCalledWith(50)
  });

  it("should do nothing if completing a non-existent task", () => {
    store.getState().completeTask("not_existent")

    expect(store.getState().activities.length).toBe(0)
    expect(mockAddLp).not.toHaveBeenCalled()
  });

  describe("MVP core loop", () => {
    const apiTask = {
      _id: "665f00000000000000000001",
      title: "Morning Hydration",
      description: "Drink water",
      lifepoints: 10,
      category: ["Health", "Morning Routine"],
      icon: "water"
    };

    let mockAddExperience;
    let mockNotifyQuestSystem;

    beforeEach(() => {
      mockAddExperience = jest.fn();
      mockNotifyQuestSystem = jest.fn();
      store.setState({ addExperience: mockAddExperience, notifyQuestSystem: mockNotifyQuestSystem });
    });

    it("should track an API task object and keep a normalized snapshot", () => {
      store.getState().trackTask(apiTask);

      expect(store.getState().activeTaskIds).toEqual([apiTask._id]);
      expect(store.getState().trackedTasks[apiTask._id]).toMatchObject({
        id: apiTask._id,
        title: "Morning Hydration",
        lp: 10,
        xp: 10,
        category: "Health"
      });
    });

    it("should complete a tracked API task by ID and award LP, XP and quest progress", () => {
      store.getState().trackTask(apiTask);
      const completed = store.getState().completeTask(apiTask._id);

      expect(completed).toMatchObject({ id: apiTask._id, lp: 10 });
      expect(store.getState().activeTaskIds).toEqual([]);
      expect(store.getState().trackedTasks).toEqual({});
      expect(store.getState().activities[0]).toMatchObject({ taskId: apiTask._id, points: 10 });
      expect(mockAddLp).toHaveBeenCalledWith(10);
      expect(mockAddExperience).toHaveBeenCalledWith(10);
      expect(mockNotifyQuestSystem).toHaveBeenCalledWith("TASK_COMPLETED", { category: "Health" });
    });

    it("should complete an untracked API task object directly (insta-track)", () => {
      const completed = store.getState().completeTask(apiTask);

      expect(completed?.id).toBe(apiTask._id);
      expect(store.getState().completedTaskIds).toEqual([apiTask._id]);
      expect(mockAddLp).toHaveBeenCalledWith(10);
    });

    it("should return null when completing an unknown task ID", () => {
      expect(store.getState().completeTask("unknown")).toBeNull();
      expect(mockAddExperience).not.toHaveBeenCalled();
    });

    it("should remove the snapshot when a task is cancelled", () => {
      store.getState().trackTask(apiTask);
      store.getState().cancelTask(apiTask._id);

      expect(store.getState().trackedTasks).toEqual({});
    });

    it("should remember the backend run of a tracked task", () => {
      store.getState().trackTask(apiTask);
      store.getState().setTaskRunId(apiTask._id, "run-1");

      expect(store.getState().trackedTasks[apiTask._id].runId).toBe("run-1");
    });

    it("should ignore run ids for tasks that are not tracked", () => {
      store.getState().setTaskRunId("unknown", "run-1");

      expect(store.getState().trackedTasks).toEqual({});
    });

    // Deckt ab: Logout verwirft Journal sowie laufende und erledigte Tasks
    // Ablauf: Task tracken, Run-ID setzen, Task abschließen und neuen tracken, resetDataState, alles leer
    it("should drop activities and all task state via resetDataState", () => {
      store.getState().trackTask(apiTask);
      store.getState().setTaskRunId(apiTask._id, "run-1");
      store.getState().completeTask(apiTask._id);
      store.getState().trackTask(apiTask);

      store.getState().resetDataState();

      const state = store.getState();
      expect(state.activities).toEqual([]);
      expect(state.activeTaskIds).toEqual([]);
      expect(state.completedTaskIds).toEqual([]);
      expect(state.trackedTasks).toEqual({});
    });
  });
});
