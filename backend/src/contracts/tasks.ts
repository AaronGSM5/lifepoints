import { z } from "zod";

import { PageQuery, Tier, Uuid } from "./common.js";

export const TaskDto = z.object({
  id: Uuid,
  slug: z.string(),
  title: z.string(),
  description: z.string(),
  categories: z.array(z.string()),
  icon: z.string(),
  image: z.string().nullable(),
  substeps: z.array(z.object({ title: z.string(), description: z.string().optional() })),
  inputUnit: z.string().nullable(),
  estimatedMinutes: z.number().int().nullable(),
  defaultTier: Tier,
  points: z.object({ easy: z.number().int(), middle: z.number().int(), hard: z.number().int() }),
  // Basispunkte der Standardstufe (ohne Boni), zur Anzeige im Katalog
  lifepoints: z.number().int()
});
export type TaskDto = z.infer<typeof TaskDto>;

export const TaskSummary = TaskDto.pick({ id: true, slug: true, title: true, icon: true, categories: true });
export type TaskSummary = z.infer<typeof TaskSummary>;

export const ListTasksQuery = PageQuery.extend({
  category: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100)
});
