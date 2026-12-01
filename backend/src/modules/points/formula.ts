// Reine Punkteberechnung beim Abschließen eines Tasks:
// Basispunkte der Stufe × Event-Multiplikator × New-Task-Bonus, mindestens MIN_POINTS.
export const MIN_POINTS = 10;
// Bonus beim ersten erfolgreichen Abschluss eines Tasks. Wert ist ein Startwert und kann nachjustiert werden.
export const NEW_TASK_BONUS = 1.2;

export type Tier = "easy" | "middle" | "hard";

export type RunPointsInput = {
  readonly tier: Tier;
  readonly basePoints: number;
  readonly eventMultiplier: number;
  readonly isFirstCompletion: boolean;
};

export type RunPointsBreakdown = {
  readonly tier: Tier;
  readonly base: number;
  readonly eventMultiplier: number;
  readonly newTaskBonus: number;
  readonly total: number;
};

export const calculateRunPoints = (input: RunPointsInput): RunPointsBreakdown => {
  const newTaskBonus = input.isFirstCompletion ? NEW_TASK_BONUS : 1;
  const total = Math.max(MIN_POINTS, Math.round(input.basePoints * input.eventMultiplier * newTaskBonus));
  return { tier: input.tier, base: input.basePoints, eventMultiplier: input.eventMultiplier, newTaskBonus, total };
};
