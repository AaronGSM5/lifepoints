import { and, isNull, notInArray, sql } from "drizzle-orm";
import { z } from "zod";

import type { Db } from "../../db/client.js";
import { newId } from "../../lib/ids.js";
import { tasks } from "./schema.js";

// Format der Katalogdatei seed/tasks.json. Tasks werden nur über dieses Import-Skript angelegt oder geändert.
const Points = z.number().int().min(10);
export const CatalogEntry = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  description: z.string().min(1),
  categories: z.array(z.string().min(1)).min(1),
  icon: z.string().default(""),
  image: z.string().url().nullable().default(null),
  substeps: z.array(z.object({ title: z.string(), description: z.string().optional() })).default([]),
  inputUnit: z.string().nullable().default(null),
  estimatedMinutes: z.number().int().positive().nullable().default(null),
  defaultTier: z.enum(["easy", "middle", "hard"]).default("middle"),
  points: z.object({ easy: Points, middle: Points, hard: Points }),
  factors: z.record(z.string(), z.number().int().min(1).max(5)).nullable().default(null),
  scalable: z.boolean().default(false),
  translations: z
    .record(z.string(), z.object({ title: z.string().optional(), description: z.string().optional() }))
    .default({})
});
export const Catalog = z.array(CatalogEntry).superRefine((entries, ctx) => {
  const seen = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.slug)) ctx.addIssue({ code: "custom", message: `Doppelter slug: ${e.slug}` });
    seen.add(e.slug);
  }
});
export type Catalog = z.infer<typeof Catalog>;

export type ImportSummary = { readonly upserted: number; readonly archived: number };

// Upsert per slug. Tasks, die nicht mehr in der Datei stehen, werden archiviert (nie gelöscht: Runs verweisen auf sie).
export const importCatalog = async (db: Db, catalog: Catalog): Promise<ImportSummary> =>
  db.transaction(async (tx) => {
    for (const e of catalog) {
      const values = {
        title: e.title,
        description: e.description,
        categories: e.categories,
        icon: e.icon,
        image: e.image,
        substeps: e.substeps,
        inputUnit: e.inputUnit,
        estimatedMinutes: e.estimatedMinutes,
        defaultTier: e.defaultTier,
        pointsEasy: e.points.easy,
        pointsMiddle: e.points.middle,
        pointsHard: e.points.hard,
        factors: e.factors,
        scalable: e.scalable,
        translations: e.translations,
        archivedAt: null
      };
      await tx
        .insert(tasks)
        .values({ id: newId(), slug: e.slug, ...values })
        .onConflictDoUpdate({ target: tasks.slug, set: { ...values, updatedAt: sql`now()` } });
    }
    const slugs = catalog.map((e) => e.slug);
    const archived = await tx
      .update(tasks)
      .set({ archivedAt: new Date() })
      .where(and(isNull(tasks.archivedAt), slugs.length ? notInArray(tasks.slug, slugs) : undefined))
      .returning({ id: tasks.id });
    return { upserted: catalog.length, archived: archived.length };
  });
