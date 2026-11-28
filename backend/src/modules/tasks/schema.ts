import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const taskTier = pgEnum("task_tier", ["easy", "middle", "hard"]);

export type TaskSubstep = { readonly title: string; readonly description?: string };
export type TaskTranslations = Readonly<Record<string, { readonly title?: string; readonly description?: string }>>;
// Die sieben KI-Faktoren (je 1–5), siehe „Der Lifepoints Algorithmus“.
export type TaskFactors = Readonly<Record<string, number>>;

// Statischer Katalog: wird nur über das Import-Skript (`npm run seed`) geschrieben, die App liest ihn nur.
export const tasks = pgTable(
  "tasks",
  {
    id: uuid().primaryKey(),
    slug: text().notNull().unique(),
    title: text().notNull(),
    description: text().notNull(),
    categories: text().array().notNull(),
    icon: text().notNull().default(""),
    image: text(),
    substeps: jsonb().$type<readonly TaskSubstep[]>().notNull().default([]),
    inputUnit: text(),
    estimatedMinutes: integer(),
    defaultTier: taskTier().notNull().default("middle"),
    pointsEasy: integer().notNull(),
    pointsMiddle: integer().notNull(),
    pointsHard: integer().notNull(),
    factors: jsonb().$type<TaskFactors>(),
    scalable: boolean().notNull().default(false),
    translations: jsonb().$type<TaskTranslations>().notNull().default({}),
    archivedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
  },
  (t) => [
    check("tasks_points_min", sql`${t.pointsEasy} >= 10 and ${t.pointsMiddle} >= 10 and ${t.pointsHard} >= 10`),
    check("tasks_categories_not_empty", sql`cardinality(${t.categories}) >= 1`),
    index("tasks_updated_at_idx").on(t.updatedAt)
  ]
);
