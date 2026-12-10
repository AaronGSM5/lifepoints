import { and, count, desc, eq, gte, inArray, lt, lte, ne, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import type { Progress } from "../../contracts/runs.js";
import type { Db, SqlExecutor, Tx } from "../../db/client.js";
import type { SendJob } from "../../jobs/queue.js";
import { type LocalDate, toLocalDate } from "../../lib/dates.js";
import { newId } from "../../lib/ids.js";
import { err, ok, type Result } from "../../lib/result.js";
import Points, { type RunPointsBreakdown, type Tier } from "../points/index.js";
import Progression from "../progression/index.js";
import Tasks, { type TaskRow } from "../tasks/index.js";
import { checkCompletion, type CompletionRejection } from "./rules.js";
import { taskRuns } from "./schema.js";

export type RunRow = typeof taskRuns.$inferSelect;

// Effekte am Rand: Transaktion, Outbox und Uhrzeit kommen als Parameter.
export type RunCtx = {
  readonly tx: Tx;
  readonly sql: SqlExecutor;
  readonly send: SendJob;
  readonly now: Date;
  readonly user: { readonly id: string; readonly timezone: string };
};

export type Reward = {
  readonly lifepoints: number;
  readonly breakdown: RunPointsBreakdown;
  readonly leveledUp: boolean;
  readonly progress: Progress;
};

export type RunResult = { readonly run: RunRow; readonly task: TaskRow; readonly reward: Reward | null };

export type StartError = "task_not_found" | "task_archived" | "task_already_active" | "run_id_taken";
export type CompleteError = "run_not_found" | "run_not_active" | CompletionRejection;

const findRun = async (tx: Tx, id: string): Promise<RunRow | null> => {
  const [row] = await tx.select().from(taskRuns).where(eq(taskRuns.id, id)).for("update");
  return row ?? null;
};

export const startRun = async (
  ctx: RunCtx,
  input: {
    readonly id?: string | undefined;
    readonly taskId: string;
    readonly tier?: Tier | undefined;
    readonly inputValue?: number | undefined;
    readonly startedAt?: Date | undefined;
    readonly complete?: boolean | undefined;
    readonly completedAt?: Date | undefined;
  }
): Promise<Result<RunResult, StartError | CompleteError>> => {
  const task = await Tasks.getTask(ctx.tx, input.taskId);
  if (!task) return err("task_not_found");

  const id = input.id ?? newId();
  if (input.id) {
    const existing = await findRun(ctx.tx, input.id);
    if (existing) {
      // Wiederholter Request mit derselben ID: idempotent
      if (existing.userId !== ctx.user.id || existing.taskId !== input.taskId) return err("run_id_taken");
      return ok({ run: existing, task, reward: null });
    }
  }
  if (task.archivedAt) return err("task_archived");

  const startedAt = input.startedAt && input.startedAt < ctx.now ? input.startedAt : ctx.now;
  const [run] = await ctx.tx
    .insert(taskRuns)
    .values({
      id,
      userId: ctx.user.id,
      taskId: task.id,
      tier: input.tier ?? task.defaultTier,
      status: "active",
      inputValue: input.inputValue ?? null,
      startedAt
    })
    .onConflictDoNothing()
    .returning();
  if (!run) {
    // Konflikt am Unique-Index „ein aktiver Durchlauf pro Task“ (oder eine parallel vergebene ID).
    // Insta-Track auf einen bereits laufenden Task schließt diesen Durchlauf ab, statt mit 409 abzulehnen
    // (z. B. wenn die App die Run-ID nicht kennt, weil der Start noch lief oder auf einem anderen Gerät erfolgte).
    const active = input.complete ? await findActiveRun(ctx.tx, ctx.user.id, task.id) : null;
    if (!active) return err("task_already_active");
    return completeRun(ctx, active.id, { completedAt: input.completedAt, inputValue: input.inputValue });
  }

  if (!input.complete) return ok({ run, task, reward: null });
  return completeRun(ctx, run.id, { completedAt: input.completedAt, inputValue: input.inputValue });
};

const findActiveRun = async (tx: Tx, userId: string, taskId: string): Promise<RunRow | null> => {
  const [row] = await tx
    .select()
    .from(taskRuns)
    .where(and(eq(taskRuns.userId, userId), eq(taskRuns.taskId, taskId), eq(taskRuns.status, "active")));
  return row ?? null;
};

const completionsOn = async (tx: Tx, userId: string, day: LocalDate, taskId: string) => {
  const rows = await tx
    .select({ taskId: taskRuns.taskId, n: count() })
    .from(taskRuns)
    .where(and(eq(taskRuns.userId, userId), eq(taskRuns.status, "done"), eq(taskRuns.completedOn, day)))
    .groupBy(taskRuns.taskId);
  return {
    ofTask: rows.find((r) => r.taskId === taskId)?.n ?? 0,
    total: rows.reduce((sum, r) => sum + r.n, 0)
  };
};

const hasCompletedBefore = async (tx: Tx, userId: string, taskId: string, exceptRunId: string): Promise<boolean> => {
  const [row] = await tx
    .select({ id: taskRuns.id })
    .from(taskRuns)
    .where(
      and(
        eq(taskRuns.userId, userId),
        eq(taskRuns.taskId, taskId),
        eq(taskRuns.status, "done"),
        ne(taskRuns.id, exceptRunId)
      )
    )
    .limit(1);
  return row !== undefined;
};

// Schließt einen Durchlauf ab. Der Server prüft und rechnet; erst dann wird im Ledger gutgeschrieben.
export const completeRun = async (
  ctx: RunCtx,
  runId: string,
  input: { readonly completedAt?: Date | undefined; readonly inputValue?: number | undefined }
): Promise<Result<RunResult, CompleteError>> => {
  await Points.lockAccount(ctx.tx, ctx.user.id);
  const run = await findRun(ctx.tx, runId);
  if (!run || run.userId !== ctx.user.id) return err("run_not_found");
  const task = await Tasks.getTask(ctx.tx, run.taskId);
  if (!task) return err("run_not_found");
  if (run.status === "done") return ok({ run, task, reward: null }); // idempotent
  if (run.status !== "active") return err("run_not_active");

  // Punkte, Streaks und Limits richten sich nach completed_at, nicht nach dem Zeitpunkt des Syncs.
  const completedAt = input.completedAt ?? ctx.now;
  const completedOn = toLocalDate(completedAt, ctx.user.timezone);
  const done = await completionsOn(ctx.tx, ctx.user.id, completedOn, task.id);
  const check = checkCompletion({
    now: ctx.now,
    startedAt: run.startedAt,
    completedAt,
    completionsOfTaskThatDay: done.ofTask,
    completionsThatDay: done.total
  });
  if (!check.ok) return check;

  const breakdown = Points.calculateRunPoints({
    tier: run.tier,
    basePoints: Tasks.pointsForTier(task, run.tier),
    eventMultiplier: 1, // Events folgen nach dem MVP
    isFirstCompletion: !(await hasCompletedBefore(ctx.tx, ctx.user.id, task.id, run.id))
  });

  const [updated] = await ctx.tx
    .update(taskRuns)
    .set({
      status: "done",
      completedAt,
      completedOn,
      lifepointsAwarded: breakdown.total,
      inputValue: input.inputValue ?? run.inputValue
    })
    .where(eq(taskRuns.id, run.id))
    .returning();

  const credited = await Points.credit(ctx.tx, {
    userId: ctx.user.id,
    amount: breakdown.total,
    kind: "task_completed",
    refId: run.id,
    idempotencyKey: `run:${run.id}`,
    breakdown: { ...breakdown, taskId: task.id, taskSlug: task.slug },
    occurredAt: completedAt
  });
  if (!credited.ok) throw new Error(`Gutschrift für Run ${run.id} fehlgeschlagen: ${credited.error}`);

  const streak = await Progression.recordCompletionDay(ctx.tx, ctx.user.id, completedOn);
  const { balance } = credited.value;
  const before = Progression.levelFromTotal(balance.totalEarnedLifepoints - breakdown.total);
  const after = Progression.levelFromTotal(balance.totalEarnedLifepoints);

  // Outbox: das Ereignis wird in derselben Transaktion gespeichert und vom worker verarbeitet.
  await ctx.send(
    "task.completed",
    {
      userId: ctx.user.id,
      runId: run.id,
      taskId: task.id,
      lifepoints: breakdown.total,
      completedAt: completedAt.toISOString()
    },
    ctx.sql
  );

  return ok({
    run: updated!,
    task,
    reward: {
      lifepoints: breakdown.total,
      breakdown,
      leveledUp: after.level > before.level,
      progress: {
        lifepoints: balance.lifepoints,
        totalEarnedLifepoints: balance.totalEarnedLifepoints,
        ...after,
        streak: Progression.currentStreak(streak, toLocalDate(ctx.now, ctx.user.timezone))
      }
    }
  });
};

export const abandonRun = async (
  ctx: Pick<RunCtx, "tx" | "user">,
  runId: string
): Promise<Result<RunRow, "run_not_found" | "run_not_active">> => {
  const run = await findRun(ctx.tx, runId);
  if (!run || run.userId !== ctx.user.id) return err("run_not_found");
  if (run.status === "abandoned") return ok(run);
  if (run.status !== "active") return err("run_not_active");
  const [updated] = await ctx.tx
    .update(taskRuns)
    .set({ status: "abandoned" })
    .where(eq(taskRuns.id, run.id))
    .returning();
  return ok(updated!);
};

// Beim Offline-Sync: Server gewinnt bei allem, was Punkte betrifft. Ungültige Abschlüsse werden sichtbar abgelehnt.
export const rejectRun = async (tx: Tx, runId: string, reason: string): Promise<void> => {
  await tx
    .update(taskRuns)
    .set({ status: "rejected", rejectReason: reason })
    .where(and(eq(taskRuns.id, runId), eq(taskRuns.status, "active")));
};

export const insertRejectedRun = async (
  tx: Tx,
  input: {
    readonly id: string;
    readonly userId: string;
    readonly taskId: string;
    readonly tier: Tier;
    readonly startedAt: Date;
    readonly reason: string;
  }
): Promise<void> => {
  await tx
    .insert(taskRuns)
    .values({ ...input, status: "rejected", rejectReason: input.reason })
    .onConflictDoNothing({ target: taskRuns.id });
};

export const getRun = async (db: Db, userId: string, runId: string): Promise<RunRow | null> => {
  const [row] = await db
    .select()
    .from(taskRuns)
    .where(and(eq(taskRuns.id, runId), eq(taskRuns.userId, userId)));
  return row ?? null;
};

export const getRunsByIds = async (db: Db, ids: readonly string[]): Promise<ReadonlyMap<string, RunRow>> => {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select()
    .from(taskRuns)
    .where(inArray(taskRuns.id, [...new Set(ids)]));
  return new Map(rows.map((r) => [r.id, r]));
};

// Eigene Durchläufe, Cursor = ID des letzten Durchlaufs der vorigen Seite.
// status=done (Journal, Task-Historie): nach Abschlusszeitpunkt sortiert, neueste zuerst. Nach der ID (= Start)
// sortiert stünde ein lange gelaufener, gerade erst abgeschlossener Durchlauf weit hinten und fehlte auf Seite 1.
// Sonst nach der ID (UUIDv7, also nach dem Start).
export const listRuns = async (
  db: Db,
  userId: string,
  q: {
    readonly status?: RunRow["status"] | undefined;
    readonly taskId?: string | undefined;
    readonly cursor?: string | undefined;
    readonly limit: number;
  }
): Promise<readonly RunRow[]> => {
  const byCompletion = q.status === "done";
  const cursorRun = alias(taskRuns, "cursor_run");
  // Zeilenvergleich (completed_at, id) < Werte des Cursor-Durchlaufs: eindeutige Reihenfolge auch bei gleichem
  // Abschlusszeitpunkt. Unbekannter Cursor → leere Seite, wie bei der ID-Sortierung ohne passende Zeilen.
  const afterCursor = !q.cursor
    ? undefined
    : byCompletion
      ? sql`(${taskRuns.completedAt}, ${taskRuns.id}) < (${db
          .select({ completedAt: cursorRun.completedAt, id: cursorRun.id })
          .from(cursorRun)
          .where(and(eq(cursorRun.id, q.cursor), eq(cursorRun.userId, userId)))})`
      : lt(taskRuns.id, q.cursor);
  return db
    .select()
    .from(taskRuns)
    .where(
      and(
        eq(taskRuns.userId, userId),
        q.status ? eq(taskRuns.status, q.status) : undefined,
        q.taskId ? eq(taskRuns.taskId, q.taskId) : undefined,
        afterCursor
      )
    )
    .orderBy(...(byCompletion ? [desc(taskRuns.completedAt), desc(taskRuns.id)] : [desc(taskRuns.id)]))
    .limit(q.limit + 1);
};

// Anzahl erledigter Durchläufe je Kalendertag (für Quests)
export const completionsByDay = async (
  db: Db,
  userId: string,
  from: LocalDate,
  to: LocalDate
): Promise<ReadonlyMap<LocalDate, number>> => {
  const rows = await db
    .select({ day: taskRuns.completedOn, n: count() })
    .from(taskRuns)
    .where(
      and(
        eq(taskRuns.userId, userId),
        eq(taskRuns.status, "done"),
        gte(taskRuns.completedOn, from),
        lte(taskRuns.completedOn, to)
      )
    )
    .groupBy(taskRuns.completedOn);
  return new Map(rows.filter((r) => r.day !== null).map((r) => [r.day!, r.n]));
};

export const countCompleted = async (db: Db, userId: string): Promise<number> => {
  const [row] = await db
    .select({ n: count() })
    .from(taskRuns)
    .where(and(eq(taskRuns.userId, userId), eq(taskRuns.status, "done")));
  return row?.n ?? 0;
};

// Für den Offline-Sync: eigene Durchläufe, die sich seit `since` geändert haben
export const runsChangedSince = async (db: Db, userId: string, since: Date | null): Promise<readonly RunRow[]> =>
  db
    .select()
    .from(taskRuns)
    .where(and(eq(taskRuns.userId, userId), since ? sql`${taskRuns.updatedAt} > ${since}` : undefined))
    .orderBy(taskRuns.updatedAt);
