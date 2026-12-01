// Öffentliche Schnittstelle des Moduls runs (Tasks starten und abschließen).
import { toRunDto } from "./dto.js";
import { checkCompletion, LIMITS } from "./rules.js";
import {
  abandonRun,
  completeRun,
  completionsByDay,
  countCompleted,
  getRun,
  getRunsByIds,
  insertRejectedRun,
  listRuns,
  rejectRun,
  runsChangedSince,
  startRun
} from "./runs.js";

export type { CompletionRejection } from "./rules.js";
export type { CompleteError, Reward, RunCtx, RunResult, RunRow, StartError } from "./runs.js";

export default {
  startRun,
  completeRun,
  abandonRun,
  rejectRun,
  insertRejectedRun,
  getRun,
  getRunsByIds,
  listRuns,
  completionsByDay,
  countCompleted,
  runsChangedSince,
  toRunDto,
  checkCompletion,
  LIMITS
};
