import { err, ok, type Result } from "../../lib/result.js";

// Reine Prüfregeln für einen Abschluss. Gelten gleichermaßen für Online-Abschlüsse und den Offline-Sync.
export const LIMITS = {
  // Ein Abschluss darf beim Ankommen höchstens so alt sein (Sync-Fenster).
  maxAgeMs: 24 * 60 * 60 * 1000,
  // Toleranz für abweichende Geräteuhren
  maxClockSkewMs: 5 * 60 * 1000,
  maxCompletionsPerTaskPerDay: 3,
  maxCompletionsPerDay: 30
} as const;

export type CompletionRejection =
  | "completed_in_future"
  | "completed_too_long_ago"
  | "completed_before_start"
  | "daily_task_limit_reached"
  | "daily_limit_reached";

export type CompletionCheck = {
  readonly now: Date;
  readonly startedAt: Date;
  readonly completedAt: Date;
  // Bereits erledigte Durchläufe am Abschlusstag (ohne diesen)
  readonly completionsOfTaskThatDay: number;
  readonly completionsThatDay: number;
};

export const checkCompletion = (c: CompletionCheck): Result<true, CompletionRejection> => {
  const now = c.now.getTime();
  const completed = c.completedAt.getTime();
  if (completed > now + LIMITS.maxClockSkewMs) return err("completed_in_future");
  if (completed < now - LIMITS.maxAgeMs) return err("completed_too_long_ago");
  if (completed < c.startedAt.getTime()) return err("completed_before_start");
  if (c.completionsOfTaskThatDay >= LIMITS.maxCompletionsPerTaskPerDay) return err("daily_task_limit_reached");
  if (c.completionsThatDay >= LIMITS.maxCompletionsPerDay) return err("daily_limit_reached");
  return ok(true);
};
