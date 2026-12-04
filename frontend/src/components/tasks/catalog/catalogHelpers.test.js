import {
  bingoLines,
  buildBentoRows,
  buildBingoBoard,
  buildOrbit,
  buildPath,
  buildTreemap,
  categoryTone,
  chunk,
  countCompletions,
  groupByCategory,
  padNumber,
  pickTaskOfTheDay,
  shuffleForDay,
  sortByCategory,
  sortTasks} from "./catalogHelpers";

const task = (id, category, lifepoints = 50) => ({ id, title: `Task ${id}`, category, lifepoints });

const tasks = [
  task("a", ["health"], 50),
  task("b", ["selfcare"], 75),
  task("c", ["health", "social"], 25),
  task("d", ["digital"], 50),
  task("e", ["selfcare"], 100)
];

describe("catalogHelpers", () => {
  it("groups tasks by category in order of appearance, a task may be in several groups", () => {
    const groups = groupByCategory(tasks);
    expect(groups.map((g) => g.category)).toEqual(["health", "selfcare", "social", "digital"]);
    expect(groups[0]).toEqual(expect.objectContaining({ count: 2, totalLp: 75 }));
    expect(groups[2].tasks.map((t) => t.id)).toEqual(["c"]);
  });

  it("ignores tasks without category and accepts a string category", () => {
    const groups = groupByCategory([task("x", null), task("y", "special")]);
    expect(groups).toEqual([expect.objectContaining({ category: "special", count: 1 })]);
  });

  it("sorts tasks by their first category without duplicates", () => {
    expect(sortByCategory(tasks).map((t) => t.id)).toEqual(["a", "c", "b", "e", "d"]);
  });

  it("gives known categories their tone and unknown ones a stable palette tone", () => {
    expect(categoryTone("health")).toBe("rgb(47, 196, 146)");
    expect(categoryTone("gardening")).toBe(categoryTone("gardening"));
  });

  it("shuffles the same way for the same day and keeps all tasks", () => {
    const day = new Date(2026, 11, 4, 9);
    const later = new Date(2026, 11, 4, 22);
    const first = shuffleForDay(tasks, day).map((t) => t.id);
    expect(shuffleForDay(tasks, later).map((t) => t.id)).toEqual(first);
    expect([...first].sort()).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("prefers a task of the day that is neither tracked nor completed", () => {
    const date = new Date(2026, 11, 4);
    const trackedIds = new Set(["a", "b", "c"]);
    const picked = pickTaskOfTheDay(tasks, { date, trackedIds, completedCounts: { d: 1 } });
    expect(picked.id).toBe("e");
    expect(pickTaskOfTheDay([], { date })).toBeNull();
  });

  it("builds bento rows: wide, pair, pair, wide …", () => {
    const rows = buildBentoRows(tasks);
    expect(rows.map((r) => r.type)).toEqual(["wide", "pair", "pair"]);
    expect(rows.map((r) => r.items.length)).toEqual([1, 2, 2]);
    expect(buildBentoRows(tasks.slice(0, 2)).map((r) => r.type)).toEqual(["wide", "wide"]);
  });

  it("counts completions per task id", () => {
    expect(countCompletions(["a", "b", "a", 7])).toEqual({ a: 2, b: 1, 7: 1 });
  });

  it("builds a path sorted by LP with alternating offsets", () => {
    const path = buildPath(tasks);
    expect(path.map((p) => p.task.id)).toEqual(["c", "a", "d", "b", "e"]);
    expect(path.map((p) => p.offset)).toEqual([0, 1, 2, 1, 0]);
    expect(path[0].step).toBe(1);
  });

  it("pads numbers to two digits", () => {
    expect(padNumber(3)).toBe("03");
    expect(padNumber(12)).toBe("12");
  });

  it("chunks lists", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("sorts tasks by LP, title or completions", () => {
    expect(sortTasks(tasks, "lp", "desc").map((t) => t.id)).toEqual(["e", "b", "a", "d", "c"]);
    expect(sortTasks(tasks, "title", "asc").map((t) => t.id)).toEqual(["a", "b", "c", "d", "e"]);
    const done = sortTasks(tasks, "done", "desc", { completedCounts: { d: 3, a: 1 } });
    expect(done.slice(0, 2).map((t) => t.id)).toEqual(["d", "a"]);
  });

  it("builds a bingo board and fills missing fields with jokers", () => {
    const board = buildBingoBoard(tasks, 3);
    expect(board).toHaveLength(9);
    expect(board[4].type).toBe("joker");
    expect(board.filter((c) => c.type === "joker")).toHaveLength(4);
  });

  it("finds complete bingo lines, jokers count as done", () => {
    const board = buildBingoBoard(tasks.slice(0, 2), 2); // a, b, joker, joker
    expect(board.map((c) => c.type)).toEqual(["task", "task", "joker", "joker"]);
    expect(bingoLines(board, () => false, 2)).toEqual([[2, 3]]);
    expect(bingoLines(board, (t) => t.id === "a", 2)).toEqual(
      expect.arrayContaining([
        [2, 3],
        [0, 2],
        [0, 3]
      ])
    );
  });

  it("places tasks on two orbit rings starting at the top", () => {
    const orbit = buildOrbit(tasks, 3);
    expect(orbit.map((o) => o.ring)).toEqual([0, 0, 0, 1, 1]);
    expect(orbit[0].angle).toBeCloseTo(-Math.PI / 2);
    expect(orbit[3].angle).toBeCloseTo(-Math.PI / 2);
  });

  it("builds treemap rows weighted by LP", () => {
    const map = buildTreemap(tasks, 1);
    expect(map[0].category).toBe("health");
    expect(map[0].rows.map((r) => r.weight)).toEqual([50, 25]);
  });
});
