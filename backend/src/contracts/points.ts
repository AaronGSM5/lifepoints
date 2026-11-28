import { z } from "zod";

import { IsoDateTime, Uuid } from "./common.js";

export const LedgerEntryDto = z.object({
  id: Uuid,
  amount: z.number().int(),
  kind: z.enum(["task_completed", "quest_reward", "spend", "adjustment"]),
  refId: z.string().nullable(),
  breakdown: z.record(z.string(), z.unknown()).nullable(),
  occurredAt: IsoDateTime
});
