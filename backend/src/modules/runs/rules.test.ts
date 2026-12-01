import { describe, expect, it } from "vitest";

import { checkCompletion, LIMITS } from "./rules.js";

const now = new Date("2026-11-28T12:00:00Z");
const base = {
  now,
  startedAt: new Date("2026-11-28T11:00:00Z"),
  completedAt: new Date("2026-11-28T11:30:00Z"),
  completionsOfTaskThatDay: 0,
  completionsThatDay: 0
};

describe("checkCompletion", () => {
  it("akzeptiert einen plausiblen Abschluss", () => {
    expect(checkCompletion(base)).toEqual({ ok: true, value: true });
  });

  it("lehnt Zeitstempel in der Zukunft ab, toleriert aber Uhrabweichung", () => {
    expect(checkCompletion({ ...base, completedAt: new Date(now.getTime() + 60_000) }).ok).toBe(true);
    expect(checkCompletion({ ...base, completedAt: new Date(now.getTime() + 10 * 60_000) })).toEqual({
      ok: false,
      error: "completed_in_future"
    });
  });

  it("lehnt Abschlüsse außerhalb des Sync-Fensters ab", () => {
    const old = new Date(now.getTime() - LIMITS.maxAgeMs - 1);
    expect(checkCompletion({ ...base, startedAt: old, completedAt: old })).toEqual({
      ok: false,
      error: "completed_too_long_ago"
    });
  });

  it("lehnt Abschluss vor dem Start ab", () => {
    expect(checkCompletion({ ...base, completedAt: new Date("2026-11-28T10:00:00Z") }).ok).toBe(false);
  });

  it("prüft die Tageslimits", () => {
    expect(checkCompletion({ ...base, completionsOfTaskThatDay: LIMITS.maxCompletionsPerTaskPerDay })).toEqual({
      ok: false,
      error: "daily_task_limit_reached"
    });
    expect(checkCompletion({ ...base, completionsThatDay: LIMITS.maxCompletionsPerDay })).toEqual({
      ok: false,
      error: "daily_limit_reached"
    });
  });
});
