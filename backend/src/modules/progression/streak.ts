import { addDays, type LocalDate } from "../../lib/dates.js";

export type StreakState = { readonly count: number; readonly lastDay: LocalDate | null };

// Neuer Streak-Stand nach einem Abschluss an `day` (Tag in der Zeitzone des Users). Kein nächtlicher Job nötig.
export const advanceStreak = (state: StreakState, day: LocalDate): StreakState => {
  if (state.lastDay === null) return { count: 1, lastDay: day };
  if (day <= state.lastDay) return state; // gleicher Tag oder verspätet synchronisierter älterer Abschluss
  if (day === addDays(state.lastDay, 1)) return { count: state.count + 1, lastDay: day };
  return { count: 1, lastDay: day };
};

// Beim Anzeigen gilt ein Streak als gerissen, wenn der letzte Streak-Tag vor gestern liegt.
export const currentStreak = (state: StreakState, today: LocalDate): number =>
  state.lastDay !== null && state.lastDay >= addDays(today, -1) ? state.count : 0;
