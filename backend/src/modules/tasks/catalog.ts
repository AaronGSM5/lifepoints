import { and, arrayContains, asc, eq, gt, inArray, isNull } from "drizzle-orm";

import type { TaskDto, TaskSummary } from "../../contracts/tasks.js";
import type { Db } from "../../db/client.js";
import type { Tier } from "../points/formula.js";
import { tasks } from "./schema.js";

export type TaskRow = typeof tasks.$inferSelect;

export const pointsForTier = (task: Pick<TaskRow, "pointsEasy" | "pointsMiddle" | "pointsHard">, tier: Tier): number =>
  tier === "easy" ? task.pointsEasy : tier === "hard" ? task.pointsHard : task.pointsMiddle;

const localized = (task: TaskRow, lang: string) => {
  const t = task.translations[lang];
  return { title: t?.title ?? task.title, description: t?.description ?? task.description };
};

export const toTaskDto = (task: TaskRow, lang: string): TaskDto => ({
  id: task.id,
  slug: task.slug,
  ...localized(task, lang),
  categories: task.categories,
  icon: task.icon,
  image: task.image,
  substeps: [...task.substeps],
  inputUnit: task.inputUnit,
  estimatedMinutes: task.estimatedMinutes,
  defaultTier: task.defaultTier,
  points: { easy: task.pointsEasy, middle: task.pointsMiddle, hard: task.pointsHard },
  lifepoints: pointsForTier(task, task.defaultTier)
});

export const toTaskSummary = (task: TaskRow, lang: string): TaskSummary => ({
  id: task.id,
  slug: task.slug,
  title: localized(task, lang).title,
  icon: task.icon,
  categories: task.categories
});

export const listTasks = async (
  db: Db,
  q: { readonly category?: string | undefined; readonly cursor?: string | undefined; readonly limit: number }
): Promise<readonly TaskRow[]> =>
  db
    .select()
    .from(tasks)
    .where(
      and(
        isNull(tasks.archivedAt),
        q.category ? arrayContains(tasks.categories, [q.category]) : undefined,
        q.cursor ? gt(tasks.id, q.cursor) : undefined
      )
    )
    .orderBy(asc(tasks.id))
    .limit(q.limit + 1);

// Liefert auch archivierte Tasks: alte Durchläufe und Posts verweisen weiter auf sie.
export const getTask = async (db: Db, id: string): Promise<TaskRow | null> => {
  const [row] = await db.select().from(tasks).where(eq(tasks.id, id));
  return row ?? null;
};

export const getTasksByIds = async (db: Db, ids: readonly string[]): Promise<ReadonlyMap<string, TaskRow>> => {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select()
    .from(tasks)
    .where(inArray(tasks.id, [...new Set(ids)]));
  return new Map(rows.map((r) => [r.id, r]));
};

// Für den Offline-Sync: alle seit `since` geänderten Tasks (inkl. archivierter)
export const tasksChangedSince = async (db: Db, since: Date | null): Promise<readonly TaskRow[]> =>
  db
    .select()
    .from(tasks)
    .where(since ? gt(tasks.updatedAt, since) : isNull(tasks.archivedAt))
    .orderBy(asc(tasks.updatedAt));
