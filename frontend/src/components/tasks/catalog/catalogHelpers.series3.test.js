import {
  advanceDuel,
  buildDepartures,
  buildDoors,
  buildHoneycomb,
  buildWeekPlan,
  categoryBalance,
  duelChallenger,
  fitTimeBudget,
  formatClock,
  groupByCategory,
  pickSuggestion,
  plantStage,
  searchTasks,
  startDuel,
  sumMinutes,
  taskMinutes,
  tasksForMood
} from "./catalogHelpers";

const task = (id, category, lifepoints = 50, extra = {}) => ({
  id,
  title: `Task ${id}`,
  description: `About ${id}`,
  category,
  lifepoints,
  ...extra
});

const tasks = [
  task("a", ["health"], 50),
  task("b", ["selfcare"], 75),
  task("c", ["health", "social"], 100),
  task("d", ["digital"], 50, { estimatedMinutes: 2 }),
  task("e", ["selfcare"], 100)
];

describe("catalogHelpers · series 3", () => {
  it("estimates minutes from LP unless the task has its own estimate", () => {
    expect(taskMinutes(task("x", [], 50))).toBe(5);
    expect(taskMinutes(task("x", [], 75))).toBe(10);
    expect(taskMinutes(task("x", [], 100))).toBe(15);
    expect(taskMinutes(task("x", [], 10))).toBe(5);
    expect(taskMinutes(tasks[3])).toBe(2);
    expect(sumMinutes(tasks)).toBe(5 + 10 + 15 + 2 + 15);
  });

  it("fills a time budget with the best LP per minute and never exceeds it", () => {
    const result = fitTimeBudget(tasks, 12);
    expect(result.tasks.map((t) => t.id)).toEqual(["d", "a"]);
    expect(result.minutes).toBe(7);
    expect(result.lp).toBe(100);
    expect(fitTimeBudget(tasks, 1).tasks).toEqual([]);
    expect(fitTimeBudget(tasks, 999).tasks).toHaveLength(5);
  });

  it("plans a stable week from Monday with the given number of tasks per day", () => {
    const wednesday = new Date(2026, 11, 2, 9);
    const plan = buildWeekPlan(tasks, wednesday, 2);
    expect(plan).toHaveLength(7);
    expect(plan[0].date.getDay()).toBe(1);
    expect(plan[0].date.getDate()).toBe(30);
    expect(plan[2].isToday).toBe(true);
    expect(plan[1].isPast).toBe(true);
    expect(plan[3].isPast).toBe(false);
    plan.forEach((day) => expect(day.tasks).toHaveLength(2));
    // gleiche Woche → gleicher Plan
    expect(buildWeekPlan(tasks, new Date(2026, 11, 6), 2)[4].tasks).toEqual(plan[4].tasks);
  });

  it("schedules departures from the next ten minutes, spaced by duration", () => {
    const now = new Date(2026, 11, 4, 9, 41, 30);
    const departures = buildDepartures(tasks, now, 3);
    expect(departures).toHaveLength(3);
    expect(formatClock(departures[0].time)).toBe("09:50");
    const gap = (departures[1].time - departures[0].time) / 60000;
    expect(gap).toBe(taskMinutes(departures[0].task));
    const order = groupByCategory(tasks).map((group) => group.category);
    departures.forEach((entry) => expect(entry.platform).toBe(order.indexOf(entry.task.category[0]) + 1));
    expect(formatClock(buildDepartures(tasks, new Date(2026, 11, 4, 9, 50), 1)[0].time)).toBe("10:00");
  });

  it("grows plants with completions", () => {
    expect([0, 1, 2, 4, 5, 12].map(plantStage)).toEqual([0, 1, 2, 2, 3, 3]);
  });

  it("measures the category balance and finds the weakest category", () => {
    const { rows, weakest } = categoryBalance(groupByCategory(tasks), { a: 3, c: 1, b: 2 });
    const health = rows.find((row) => row.category === "health");
    expect(health).toMatchObject({ done: 4, tried: 2, total: 2, share: 1 });
    expect(rows.find((row) => row.category === "selfcare").share).toBe(0.5);
    expect(weakest.category).toBe("digital");
  });

  it("builds honeycomb rows alternating wide and narrow", () => {
    const many = Array.from({ length: 10 }, (_, i) => task(String(i), ["health"]));
    expect(buildHoneycomb(many, 4).map((row) => row.length)).toEqual([4, 3, 3]);
  });

  it("searches title, category and description with a sensible ranking", () => {
    const translate = (key, fallback) =>
      ({ "categories.digital": "Digitales", "Task e": "Écoute" })[key] ?? fallback ?? key;
    expect(searchTasks(tasks, "", translate)).toBe(tasks);
    expect(searchTasks(tasks, "digi", translate).map((t) => t.id)).toEqual(["d"]);
    expect(searchTasks(tasks, "ecou", translate).map((t) => t.id)).toEqual(["e"]);
    expect(searchTasks(tasks, "about c", translate).map((t) => t.id)).toEqual(["c"]);
    expect(searchTasks(tasks, "task", translate).map((t) => t.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("matches tasks to a mood and falls back to all tasks", () => {
    expect(tasksForMood(tasks, "energetic").tasks.map((t) => t.id)).toEqual(["a", "c"]);
    expect(tasksForMood(tasks, "curious")).toEqual({ tasks, fallback: true });
  });

  it("keeps the champion of a duel until it loses", () => {
    let state = startDuel(tasks, "seed");
    const first = state.champion;
    const challenger = duelChallenger(state);
    state = advanceDuel(state, "champion");
    expect(state.champion).toBe(first);
    expect(state.rounds).toBe(1);
    const next = duelChallenger(state);
    state = advanceDuel(state, "challenger");
    expect(state.champion).toBe(next);
    expect(next).not.toBe(challenger);
    while (duelChallenger(state)) state = advanceDuel(state, "champion");
    expect(state.rounds).toBe(tasks.length - 1);
    expect(advanceDuel(state, "challenger")).toBe(state);
  });

  it("opens one door per day of the month", () => {
    const doors = buildDoors(tasks, new Date(2026, 11, 4), 24);
    expect(doors).toHaveLength(24);
    expect(doors.slice(0, 5).map((door) => door.state)).toEqual(["past", "past", "past", "today", "locked"]);
    expect(doors[5].task).toBe(doors[0].task);
    expect(buildDoors([], new Date())).toEqual([]);
  });

  it("suggests unseen tasks, shorter or with more LP on request", () => {
    const first = () => 0;
    expect(pickSuggestion(tasks, { seen: ["a", "b"], random: first }).id).toBe("c");
    expect(pickSuggestion(tasks, { current: tasks[2], seen: ["c"], mode: "shorter", random: first }).id).toBe("a");
    expect(pickSuggestion(tasks, { current: tasks[0], seen: ["a"], mode: "more", random: first }).id).toBe("b");
    // alles gesehen → wieder von vorn, aber nicht derselbe
    const all = tasks.map((t) => t.id);
    expect(pickSuggestion(tasks, { current: tasks[0], seen: all, random: first }).id).toBe("b");
  });
});
