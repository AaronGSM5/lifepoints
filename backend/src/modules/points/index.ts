// Öffentliche Schnittstelle des Moduls points. Einziges Modul, das Punkte schreibt.
import { calculateRunPoints, MIN_POINTS, NEW_TASK_BONUS } from "./formula.js";
import { credit, existingKeys, getBalance, listTransactions, lockAccount, recomputeBalance, spend } from "./ledger.js";

export type { RunPointsBreakdown, Tier } from "./formula.js";
export type { Balance, Credited, LedgerEntry } from "./ledger.js";

export default {
  calculateRunPoints,
  credit,
  spend,
  getBalance,
  lockAccount,
  existingKeys,
  listTransactions,
  recomputeBalance,
  MIN_POINTS,
  NEW_TASK_BONUS
};
