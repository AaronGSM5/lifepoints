import { mapActiveRun, mapDoneRun } from "./runsMappers";

const task = {
  id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
  slug: "bed-boost",
  title: "Bett-Boost",
  icon: "bed",
  categories: ["selfcare", "home"]
};

const run = {
  id: "0190a5c4-aaaa-7c3a-9b2e-1f2a3b4c5d6e",
  taskId: task.id,
  tier: "middle",
  status: "done",
  inputValue: null,
  startedAt: "2026-12-10T07:00:00.000Z",
  completedAt: "2026-12-10T08:00:00.000Z",
  completedOn: "2026-12-10",
  lifepointsAwarded: 90,
  rejectReason: null,
  task
};

describe("runsMappers", () => {
  it("maps an active run to a Today entry (task id, run id)", () => {
    expect(mapActiveRun({ ...run, status: "active", completedAt: null, lifepointsAwarded: null })).toEqual({
      id: task.id,
      runId: run.id,
      title: "Bett-Boost",
      icon: "bed",
      category: "selfcare",
      startedAt: "2026-12-10T07:00:00.000Z"
    });
  });

  // Deckt ab: Journal zeigt die vom Server vergebenen Punkte (inkl. Bonus) und den Abschlusszeitpunkt
  it("maps a done run to a journal entry with the awarded LP", () => {
    expect(mapDoneRun(run)).toEqual({
      id: run.id,
      runId: run.id,
      taskId: task.id,
      title: "Bett-Boost",
      icon: "bed",
      time: "2026-12-10T08:00:00.000Z",
      points: 90,
      type: "earn"
    });
  });

  it("falls back to 0 LP when the server awarded none", () => {
    expect(mapDoneRun({ ...run, lifepointsAwarded: null }).points).toBe(0);
  });
});
