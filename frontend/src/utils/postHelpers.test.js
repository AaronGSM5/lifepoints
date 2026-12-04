import {
  buildTaskMenuSections,
  canContinueToDetails,
  CAPTION_MAX_LENGTH,
  filterTasksByQuery,
  getCreatePostLayout,
  getRecentlyCompletedTasks
} from "./postHelpers";

const NOW = new Date("2026-12-04T12:00:00.000Z").getTime();
const hoursAgo = (h) => new Date(NOW - h * 60 * 60 * 1000).toISOString();

const activity = (taskId, title, h, extra = {}) => ({
  id: `act-${taskId}-${h}`,
  taskId,
  title,
  points: 20,
  type: "gain",
  icon: "leaf",
  time: hoursAgo(h),
  ...extra
});

describe("getRecentlyCompletedTasks", () => {
  it("returns tasks completed in the last 24 h, newest first, with completion time and points", () => {
    const activities = [
      activity("t-old", "Gestern", 30),
      activity("t-2", "Müll sammeln", 5, { points: 40 }),
      activity("t-1", "Joggen", 1, { points: 15 })
    ];

    expect(getRecentlyCompletedTasks(activities, NOW)).toEqual([
      { id: "t-1", title: "Joggen", icon: "leaf", points: 15, completedAt: hoursAgo(1) },
      { id: "t-2", title: "Müll sammeln", icon: "leaf", points: 40, completedAt: hoursAgo(5) }
    ]);
  });

  it("includes the 24 h boundary and excludes anything older or in the future", () => {
    const activities = [
      activity("t-edge", "Genau 24 h", 24),
      activity("t-over", "24 h + 1 min", 24 + 1 / 60),
      activity("t-future", "Zukunft", -1)
    ];

    expect(getRecentlyCompletedTasks(activities, NOW).map((task) => task.id)).toEqual(["t-edge"]);
  });

  it("lists a task completed twice only once, with its newest completion", () => {
    const activities = [activity("t-1", "Joggen", 2, { points: 15 }), activity("t-1", "Joggen", 8, { points: 15 })];

    const result = getRecentlyCompletedTasks(activities, NOW);

    expect(result).toHaveLength(1);
    expect(result[0].completedAt).toBe(hoursAgo(2));
  });

  it("treats numeric and string task ids as the same task", () => {
    const activities = [activity(7, "Lokaler Task", 1), activity("7", "Lokaler Task", 3)];

    expect(getRecentlyCompletedTasks(activities, NOW)).toHaveLength(1);
  });

  it("ignores entries without a task", () => {
    const activities = [{ id: "bonus", type: "gain", points: 50, time: hoursAgo(1) }, activity("t-1", "Joggen", 1)];

    expect(getRecentlyCompletedTasks(activities, NOW).map((task) => task.id)).toEqual(["t-1"]);
  });

  it("returns an empty list for no activities", () => {
    expect(getRecentlyCompletedTasks([], NOW)).toEqual([]);
    expect(getRecentlyCompletedTasks(undefined, NOW)).toEqual([]);
  });
});

describe("buildTaskMenuSections", () => {
  const catalog = [
    { id: "t-1", title: "Joggen", icon: "run", lp: 15 },
    { id: "t-3", title: "Fahrrad statt Auto", icon: "bike", lp: 30 },
    { id: "t-4", title: "Pflanze gießen", icon: "leaf", lp: 5 }
  ];

  it("puts completed tasks on top and the rest of the catalog below as disabled", () => {
    const { recent, all } = buildTaskMenuSections({
      activities: [activity("t-1", "Joggen", 1)],
      catalog,
      now: NOW
    });

    expect(recent.map((task) => task.id)).toEqual(["t-1"]);
    expect(recent[0].disabled).toBe(false);
    expect(all).toEqual([
      { id: "t-3", title: "Fahrrad statt Auto", icon: "bike", points: 30, disabled: true },
      { id: "t-4", title: "Pflanze gießen", icon: "leaf", points: 5, disabled: true }
    ]);
  });

  it("shows the whole catalog as disabled when nothing was completed in the last 24 h", () => {
    const { recent, all } = buildTaskMenuSections({
      activities: [activity("t-1", "Joggen", 30)],
      catalog,
      now: NOW
    });

    expect(recent).toEqual([]);
    expect(all.map((task) => task.id)).toEqual(["t-1", "t-3", "t-4"]);
    expect(all.every((task) => task.disabled)).toBe(true);
  });

  it("keeps completed tasks that are not in the catalog (e.g. catalog not loaded yet)", () => {
    const { recent, all } = buildTaskMenuSections({
      activities: [activity("t-9", "Offline-Task", 2)],
      catalog: undefined,
      now: NOW
    });

    expect(recent.map((task) => task.id)).toEqual(["t-9"]);
    expect(all).toEqual([]);
  });
});

describe("filterTasksByQuery", () => {
  const tasks = [
    { id: "a", title: "Joggen im Park" },
    { id: "b", title: "Müll sammeln" },
    { id: "c", title: "JOGA am Morgen" }
  ];

  it("matches the title case-insensitively and ignores surrounding spaces", () => {
    expect(filterTasksByQuery(tasks, "  jog ").map((task) => task.id)).toEqual(["a"]);
    expect(filterTasksByQuery(tasks, "MÜLL").map((task) => task.id)).toEqual(["b"]);
    expect(filterTasksByQuery(tasks, "jo").map((task) => task.id)).toEqual(["a", "c"]);
  });

  it("returns all tasks for an empty query and none for no match", () => {
    expect(filterTasksByQuery(tasks, "")).toEqual(tasks);
    expect(filterTasksByQuery(tasks, "   ")).toEqual(tasks);
    expect(filterTasksByQuery(tasks, "schwimmen")).toEqual([]);
  });
});

describe("canContinueToDetails", () => {
  it("needs both an image and a task", () => {
    expect(canContinueToDetails({ media: { uri: "file://a.jpg" }, taskId: "t-1" })).toBe(true);
    expect(canContinueToDetails({ media: { uri: "file://a.jpg" }, taskId: 7 })).toBe(true);
    expect(canContinueToDetails({ media: null, taskId: "t-1" })).toBe(false);
    expect(canContinueToDetails({ media: { uri: "file://a.jpg" }, taskId: null })).toBe(false);
    expect(canContinueToDetails({ media: { uri: "" }, taskId: "t-1" })).toBe(false);
    expect(canContinueToDetails({})).toBe(false);
  });
});

describe("CAPTION_MAX_LENGTH", () => {
  it("matches the backend limit of CreatePostBody.caption", () => {
    expect(CAPTION_MAX_LENGTH).toBe(500);
  });
});

describe("getCreatePostLayout", () => {
  const devices = {
    "iPhone SE": { width: 375, height: 667, insets: { top: 20, bottom: 0 } },
    "iPhone 14": { width: 390, height: 844, insets: { top: 47, bottom: 34 } },
    "Pixel 7": { width: 412, height: 915, insets: { top: 24, bottom: 24 } }
  };

  it("uses a 4:5 preview, capped at 55 % of the screen height", () => {
    expect(getCreatePostLayout(devices["iPhone 14"]).previewHeight).toBeCloseTo(844 * 0.55);
    expect(getCreatePostLayout(devices["iPhone SE"]).previewHeight).toBeCloseTo(667 * 0.55);
    // Breites, sehr hohes Gerät: 4:5 der Breite ist kleiner als 55 % der Höhe
    expect(getCreatePostLayout({ width: 300, height: 1000, insets: { top: 0, bottom: 0 } }).previewHeight).toBeCloseTo(375);
  });

  it("splits the width into 4 square tiles with 2 pt gaps", () => {
    expect(getCreatePostLayout(devices["iPhone 14"]).tileSize).toBeCloseTo((390 - 3 * 2) / 4);
    expect(getCreatePostLayout(devices["iPhone SE"]).tileSize).toBeCloseTo((375 - 3 * 2) / 4);
  });

  it("has a 64 pt action bar and pads the gallery so the last row clears it", () => {
    const layout = getCreatePostLayout(devices["iPhone 14"]);
    expect(layout.actionBarHeight).toBe(64);
    expect(layout.galleryBottomPadding).toBe(64 + 12 + 34);
    expect(getCreatePostLayout(devices["iPhone SE"]).galleryBottomPadding).toBe(64 + 12);
  });

  it.each(Object.keys(devices))("keeps two full gallery rows visible above the action bar on %s", (name) => {
    const device = devices[name];
    const { previewHeight, tileSize, galleryHeaderHeight, galleryBottomPadding } = getCreatePostLayout(device);

    const twoRowsBottom = previewHeight + galleryHeaderHeight + 2 * tileSize + 2;
    expect(galleryHeaderHeight).toBe(36);
    expect(twoRowsBottom).toBeLessThanOrEqual(device.height - galleryBottomPadding);
  });
});
