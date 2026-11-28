import type { RawTaskRun } from "../../contracts/sync.js";
import { type Database, withResultTransaction } from "../../db/client.js";
import type { SendJob } from "../../jobs/queue.js";
import { ok } from "../../lib/result.js";
import Runs, { type RunRow } from "../runs/index.js";
import Tasks, { type TaskRow } from "../tasks/index.js";

// Bereits gesendete Datensätze dürfen erneut kommen (idempotent). Die Überlappung fängt Schreibvorgänge ab,
// die zum Pull-Zeitpunkt noch in einer offenen Transaktion steckten.
const PULL_OVERLAP_MS = 5_000;

const ms = (d: Date | null): number | null => (d ? d.getTime() : null);

const rawTask = (t: TaskRow, lang: string) => {
  const dto = Tasks.toTaskDto(t, lang);
  return {
    id: t.id,
    slug: t.slug,
    title: dto.title,
    description: dto.description,
    // WatermelonDB kennt nur string/number/boolean: Listen als JSON
    categories: JSON.stringify(t.categories),
    substeps: JSON.stringify(t.substeps),
    icon: t.icon,
    image: t.image,
    input_unit: t.inputUnit,
    estimated_minutes: t.estimatedMinutes,
    default_tier: t.defaultTier,
    points_easy: t.pointsEasy,
    points_middle: t.pointsMiddle,
    points_hard: t.pointsHard,
    lifepoints: dto.lifepoints,
    created_at: ms(t.createdAt),
    updated_at: ms(t.updatedAt)
  };
};

const rawRun = (r: RunRow) => ({
  id: r.id,
  task_id: r.taskId,
  tier: r.tier,
  status: r.status,
  input_value: r.inputValue,
  started_at: ms(r.startedAt),
  completed_at: ms(r.completedAt),
  completed_on: r.completedOn,
  lifepoints_awarded: r.lifepointsAwarded,
  reject_reason: r.rejectReason,
  created_at: ms(r.createdAt),
  updated_at: ms(r.updatedAt)
});

export const pull = async (
  database: Database,
  user: { readonly id: string; readonly language: string },
  lastPulledAt: number | null,
  now: Date
) => {
  const timestamp = now.getTime();
  const since = lastPulledAt === null ? null : new Date(lastPulledAt - PULL_OVERLAP_MS);
  const [taskRows, runRows] = await Promise.all([
    Tasks.tasksChangedSince(database.db, since),
    Runs.runsChangedSince(database.db, user.id, since)
  ]);
  const activeTasks = taskRows.filter((t) => t.archivedAt === null).map((t) => rawTask(t, user.language));
  const archivedTaskIds = since ? taskRows.filter((t) => t.archivedAt !== null).map((t) => t.id) : [];
  const runs = runRows.map(rawRun);
  const split = <T>(rows: T[]) =>
    since === null ? { created: rows, updated: [] as T[] } : { created: [] as T[], updated: rows };
  return {
    changes: {
      tasks: { ...split(activeTasks), deleted: archivedTaskIds },
      // Durchläufe werden nie gelöscht
      task_runs: { ...split(runs), deleted: [] as string[] }
    },
    timestamp
  };
};

export type PushContext = {
  readonly database: Database;
  readonly send: SendJob;
  readonly now: Date;
  readonly user: { readonly id: string; readonly timezone: string };
};

// Wendet einen vom Gerät gesendeten Durchlauf an. Jeder Datensatz in eigener Transaktion,
// damit ein ungültiger Datensatz die übrigen nicht blockiert. Der Server gewinnt bei allem, was Punkte betrifft.
export const pushRun = async (
  ctx: PushContext,
  raw: RawTaskRun
): Promise<{ readonly id: string; readonly reason: string } | null> => {
  const startedAt = new Date(raw.started_at);
  const outcome = await withResultTransaction(ctx.database, async (tx, sql) => {
    const runCtx = { tx, sql, send: ctx.send, now: ctx.now, user: ctx.user };
    let run = await Runs.getRun(tx, ctx.user.id, raw.id);
    if (!run) {
      const started = await Runs.startRun(runCtx, {
        id: raw.id,
        taskId: raw.task_id,
        tier: raw.tier ?? undefined,
        inputValue: raw.input_value ?? undefined,
        startedAt
      });
      if (!started.ok) return started;
      run = started.value.run;
    }
    // Abgeschlossene Durchläufe ändert das Gerät nicht mehr
    if (run.status !== "active") return ok(null);
    if (raw.status === "done") {
      const completed = await Runs.completeRun(runCtx, run.id, {
        completedAt: raw.completed_at ? new Date(raw.completed_at) : undefined,
        inputValue: raw.input_value ?? undefined
      });
      return completed.ok ? ok(null) : completed;
    }
    if (raw.status === "abandoned") {
      const abandoned = await Runs.abandonRun(runCtx, run.id);
      return abandoned.ok ? ok(null) : abandoned;
    }
    return ok(null);
  });
  if (outcome.ok) return null;

  const reason = outcome.error;
  // ID gehört jemand anderem: nichts schreiben, nur melden
  if (reason === "run_id_taken" || reason === "task_not_found") return { id: raw.id, reason };
  await withResultTransaction(ctx.database, async (tx) => {
    const existing = await Runs.getRun(tx, ctx.user.id, raw.id);
    if (existing) await Runs.rejectRun(tx, raw.id, reason);
    else {
      const task = await Tasks.getTask(tx, raw.task_id);
      await Runs.insertRejectedRun(tx, {
        id: raw.id,
        userId: ctx.user.id,
        taskId: raw.task_id,
        tier: raw.tier ?? task?.defaultTier ?? "middle",
        startedAt: startedAt < ctx.now ? startedAt : ctx.now,
        reason
      });
    }
    return ok(null);
  });
  return { id: raw.id, reason };
};
