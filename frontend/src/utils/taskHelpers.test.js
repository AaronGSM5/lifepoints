import { calculateStepPoints, calculateTaskProgress, normalizeTask } from "./taskHelpers";

describe("calculateTaskProgress", () => {
  it("should return 0 if no substeps exist", () => {
    expect(calculateTaskProgress(undefined)).toBe(0);
    expect(calculateTaskProgress([])).toBe(0);
  });

  it("should calculate the correct progress", () => {
    const mockSteps = [
      { id: "1", completed: true },
      { id: "2", completed: false }
    ];
    expect(calculateTaskProgress(mockSteps)).toBe(50);
  });

  it("should round the progress", () => {
    const mockSteps = [
      { id: "1", completed: true },
      { id: "2", completed: false },
      { id: "3", completed: false }
    ];
    expect(calculateTaskProgress(mockSteps)).toBe(33);
  });
});

describe("calculateStepPoints", () => {
  it("should return 0 on invalid substeps or missing lp", () => {
    expect(calculateStepPoints([], 100)).toBe(0);
    expect(calculateStepPoints(undefined, 100)).toBe(0);
    expect(calculateStepPoints([{ id: "1" }], null)).toBe(0);
    expect(calculateStepPoints([{ id: "1" }], "100")).toBe(0);
    expect(calculateStepPoints([{ id: "1" }], -50)).toBe(0);
  });

  it("should calculate the correct rouded points per substeps", () => {
    const mockSteps = [
      { id: "1", completed: false },
      { id: "2", completed: false },
      { id: "3", completed: false }
    ];
    expect(calculateStepPoints(mockSteps, 100)).toBe(33);
  });

  it("should split the LP if its even", () => {
    const mockSteps = [
      { id: "1", completed: false },
      { id: "2", completed: false }
    ];
    expect(calculateStepPoints(mockSteps, 100)).toBe(50);
  });
});

describe("normalizeTask", () => {
  it("should normalize an API task (lifepoints, category array, _id)", () => {
    expect(normalizeTask({ _id: "abc", title: "T", lifepoints: 15, category: ["Health", "X"], icon: "water" })).toEqual(
      {
        id: "abc",
        title: "T",
        description: undefined,
        category: "Health",
        icon: "water",
        lp: 15
      }
    );
  });

  // Form von mapTask (GET /tasks): id, lp und lifepoints, Kategorien als Array; kein eigenes XP mehr
  it("should normalize a mapped backend task without XP", () => {
    const task = normalizeTask({
      id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
      title: "Bed Boost",
      lp: 50,
      lifepoints: 50,
      category: ["selfcare"]
    });

    expect(task).toMatchObject({ id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e", lp: 50, category: "selfcare" });
    expect(task).not.toHaveProperty("xp");
  });

  it("should return null for invalid input", () => {
    expect(normalizeTask(null)).toBeNull();
    expect(normalizeTask("1")).toBeNull();
    expect(normalizeTask({ title: "no id" })).toBeNull();
  });
});
