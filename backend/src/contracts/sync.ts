import { z } from "zod";

// WatermelonDB-Sync-Protokoll. Rohdatensätze nutzen snake_case-Spalten und Zeitstempel in Millisekunden.
// Auf dem Gerät `synchronize({ sendCreatedAsUpdated: true })` verwenden.

export const PullQuery = z.object({
  lastPulledAt: z
    .union([z.coerce.number().int().nonnegative(), z.literal("null")])
    .optional()
    .transform((v) => (v === undefined || v === "null" || v === 0 ? null : v)),
  schemaVersion: z.coerce.number().int().optional(),
  migration: z.string().optional()
});

const TableChanges = z.object({
  created: z.array(z.record(z.string(), z.unknown())),
  updated: z.array(z.record(z.string(), z.unknown())),
  deleted: z.array(z.string())
});

export const PullResponse = z.object({
  changes: z.object({ tasks: TableChanges, task_runs: TableChanges }),
  timestamp: z.number().int()
});

// Vom Gerät gesendeter Durchlauf. Punkte (lifepoints_awarded) bestimmt nur der Server.
export const RawTaskRun = z.object({
  id: z.string().uuid(),
  task_id: z.string().uuid(),
  tier: z.enum(["easy", "middle", "hard"]).nullish(),
  status: z.enum(["active", "done", "abandoned", "rejected"]),
  input_value: z.number().int().min(0).max(100_000).nullish(),
  started_at: z.number().int().positive(),
  completed_at: z.number().int().positive().nullish()
});
export type RawTaskRun = z.infer<typeof RawTaskRun>;

export const PushBody = z.object({
  changes: z.object({
    task_runs: z
      .object({
        created: z.array(z.unknown()).default([]),
        updated: z.array(z.unknown()).default([]),
        deleted: z.array(z.string()).default([])
      })
      .optional()
  }),
  lastPulledAt: z.number().int().nullish()
});

export const PushResponse = z.object({
  // Abgelehnte Durchläufe; der Server-Stand (status = rejected) kommt mit dem nächsten Pull
  rejected: z.array(z.object({ id: z.string(), reason: z.string() }))
});
