import { describe, expect, it } from "vitest";

import { calculateRunPoints, MIN_POINTS, NEW_TASK_BONUS } from "./formula.js";

describe("calculateRunPoints", () => {
  it("nimmt die Basispunkte der Stufe ohne Boni", () => {
    expect(calculateRunPoints({ tier: "easy", basePoints: 100, eventMultiplier: 1, isFirstCompletion: false })).toEqual(
      { tier: "easy", base: 100, eventMultiplier: 1, newTaskBonus: 1, total: 100 }
    );
  });

  it("multipliziert Event-Multiplikator und New-Task-Bonus", () => {
    const result = calculateRunPoints({ tier: "hard", basePoints: 100, eventMultiplier: 2, isFirstCompletion: true });
    expect(result.total).toBe(Math.round(100 * 2 * NEW_TASK_BONUS));
    expect(result.newTaskBonus).toBe(NEW_TASK_BONUS);
  });

  it("vergibt mindestens MIN_POINTS", () => {
    expect(
      calculateRunPoints({ tier: "easy", basePoints: 1, eventMultiplier: 1, isFirstCompletion: false }).total
    ).toBe(MIN_POINTS);
  });
});
