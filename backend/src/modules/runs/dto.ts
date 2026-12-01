import type { RunDto } from "../../contracts/runs.js";
import Tasks, { type TaskRow } from "../tasks/index.js";
import type { RunRow } from "./runs.js";

export const toRunDto = (run: RunRow, task: TaskRow, lang: string): RunDto => ({
  id: run.id,
  taskId: run.taskId,
  tier: run.tier,
  status: run.status,
  inputValue: run.inputValue,
  startedAt: run.startedAt.toISOString(),
  completedAt: run.completedAt?.toISOString() ?? null,
  completedOn: run.completedOn,
  lifepointsAwarded: run.lifepointsAwarded,
  rejectReason: run.rejectReason,
  task: Tasks.toTaskSummary(task, lang)
});
