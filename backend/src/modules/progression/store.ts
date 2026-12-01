import { eq } from "drizzle-orm";

import type { Db, Tx } from "../../db/client.js";
import type { LocalDate } from "../../lib/dates.js";
import { users } from "../auth/schema.js";
import { advanceStreak, type StreakState } from "./streak.js";

// Streak-Spalten am User gehören dem Modul progression.
export const getStreakState = async (db: Db, userId: string): Promise<StreakState> => {
  const [row] = await db
    .select({ count: users.streakCount, lastDay: users.lastStreakDay })
    .from(users)
    .where(eq(users.id, userId));
  return row ?? { count: 0, lastDay: null };
};

export const recordCompletionDay = async (tx: Tx, userId: string, day: LocalDate): Promise<StreakState> => {
  const before = await getStreakState(tx, userId);
  const after = advanceStreak(before, day);
  if (after !== before) {
    await tx.update(users).set({ streakCount: after.count, lastStreakDay: after.lastDay }).where(eq(users.id, userId));
  }
  return after;
};
