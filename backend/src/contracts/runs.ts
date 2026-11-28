import { z } from "zod";

import { IsoDateTime, LocalDate, PageQuery, Tier, Uuid } from "./common.js";
import { TaskSummary } from "./tasks.js";

export const RunStatus = z.enum(["active", "done", "abandoned", "rejected"]);

export const RunDto = z.object({
  id: Uuid,
  taskId: Uuid,
  tier: Tier,
  status: RunStatus,
  inputValue: z.number().int().nullable(),
  startedAt: IsoDateTime,
  completedAt: IsoDateTime.nullable(),
  completedOn: LocalDate.nullable(),
  lifepointsAwarded: z.number().int().nullable(),
  rejectReason: z.string().nullable(),
  task: TaskSummary
});
export type RunDto = z.infer<typeof RunDto>;

export const StartRunBody = z.object({
  // Optional auf dem Gerät erzeugte UUIDv7; macht den Request idempotent
  id: Uuid.optional(),
  taskId: Uuid,
  tier: Tier.optional(),
  inputValue: z.number().int().min(0).max(100_000).optional(),
  // Insta-Track: sofort als erledigt anlegen
  complete: z.boolean().default(false)
});

export const CompleteRunBody = z.object({
  completedAt: IsoDateTime.optional(),
  inputValue: z.number().int().min(0).max(100_000).optional()
});

export const ListRunsQuery = PageQuery.extend({
  status: RunStatus.optional(),
  taskId: Uuid.optional()
});

export const Progress = z.object({
  lifepoints: z.number().int(),
  totalEarnedLifepoints: z.number().int(),
  level: z.number().int(),
  currentXp: z.number().int(),
  nextLevelXp: z.number().int(),
  streak: z.number().int()
});
export type Progress = z.infer<typeof Progress>;

export const Reward = z.object({
  lifepoints: z.number().int(),
  breakdown: z.object({
    tier: Tier,
    base: z.number(),
    eventMultiplier: z.number(),
    newTaskBonus: z.number(),
    total: z.number().int()
  }),
  leveledUp: z.boolean(),
  progress: Progress
});

export const RunWithReward = z.object({ run: RunDto, reward: Reward.nullable() });
