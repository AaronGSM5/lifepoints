import { describe, expect, it } from "vitest";

import { advanceStreak, currentStreak } from "./streak.js";

describe("streak", () => {
  it("startet bei 1", () => {
    expect(advanceStreak({ count: 0, lastDay: null }, "2026-11-28")).toEqual({ count: 1, lastDay: "2026-11-28" });
  });

  it("zählt aufeinanderfolgende Tage hoch, auch über Monatsgrenzen", () => {
    expect(advanceStreak({ count: 3, lastDay: "2026-11-30" }, "2026-12-01")).toEqual({
      count: 4,
      lastDay: "2026-12-01"
    });
  });

  it("bleibt am selben Tag und bei älteren Abschlüssen gleich", () => {
    const state = { count: 3, lastDay: "2026-11-28" };
    expect(advanceStreak(state, "2026-11-28")).toBe(state);
    expect(advanceStreak(state, "2026-11-27")).toBe(state);
  });

  it("beginnt nach einer Lücke neu", () => {
    expect(advanceStreak({ count: 9, lastDay: "2026-11-25" }, "2026-11-28")).toEqual({
      count: 1,
      lastDay: "2026-11-28"
    });
  });

  it("gilt bei der Anzeige ab vorgestern als gerissen", () => {
    expect(currentStreak({ count: 5, lastDay: "2026-11-28" }, "2026-11-28")).toBe(5);
    expect(currentStreak({ count: 5, lastDay: "2026-11-27" }, "2026-11-28")).toBe(5);
    expect(currentStreak({ count: 5, lastDay: "2026-11-26" }, "2026-11-28")).toBe(0);
    expect(currentStreak({ count: 0, lastDay: null }, "2026-11-28")).toBe(0);
  });
});
