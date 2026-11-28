import { sql } from "drizzle-orm";
import { check, date, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { users } from "../auth/schema.js";
import { tasks, taskTier } from "../tasks/schema.js";

export const runStatus = pgEnum("run_status", ["active", "done", "abandoned", "rejected"]);

// Eine Zeile pro Start eines Tasks. Wird nie gelöscht und ist damit zugleich die History.
// Die ID kann auf dem Gerät erzeugt werden (UUIDv7), damit Offline-Durchläufe beim Sync dieselbe ID behalten.
export const taskRuns = pgTable(
  "task_runs",
  {
    id: uuid().primaryKey(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    taskId: uuid()
      .notNull()
      .references(() => tasks.id, { onDelete: "restrict" }),
    tier: taskTier().notNull(),
    status: runStatus().notNull().default("active"),
    inputValue: integer(),
    startedAt: timestamp({ withTimezone: true }).notNull(),
    completedAt: timestamp({ withTimezone: true }),
    // Kalendertag des Abschlusses in der Zeitzone des Users (Tageslimits, Quests, Streaks)
    completedOn: date({ mode: "string" }),
    // Vom Server berechnete Punkte. Die App zeigt offline nur vorläufige Werte.
    lifepointsAwarded: integer(),
    rejectReason: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    // Vom Server gesetzt; Grundlage für GET /sync/pull
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
  },
  (t) => [
    // Ein Task kann pro User nur einmal gleichzeitig aktiv sein.
    uniqueIndex("task_runs_one_active_idx")
      .on(t.userId, t.taskId)
      .where(sql`${t.status} = 'active'`),
    check(
      "task_runs_done_complete",
      sql`${t.status} <> 'done' or (${t.completedAt} is not null and ${t.completedOn} is not null and ${t.lifepointsAwarded} is not null)`
    ),
    check("task_runs_completed_after_start", sql`${t.completedAt} is null or ${t.completedAt} >= ${t.startedAt}`),
    index("task_runs_user_updated_idx").on(t.userId, t.updatedAt),
    index("task_runs_user_completed_on_idx")
      .on(t.userId, t.completedOn)
      .where(sql`${t.status} = 'done'`),
    index("task_runs_user_task_idx").on(t.userId, t.taskId, t.id)
  ]
);
