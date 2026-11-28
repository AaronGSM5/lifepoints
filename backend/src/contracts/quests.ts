import { z } from "zod";

import { LocalDate } from "./common.js";
import { Progress } from "./runs.js";

export const QuestDto = z.object({
  id: z.string(),
  title: z.string(),
  period: z.enum(["day", "week"]),
  trigger: z.literal("TASK_COMPLETED"),
  target: z.number().int(),
  progress: z.number().int(),
  reward: z.number().int(),
  completed: z.boolean(),
  claimed: z.boolean(),
  periodStart: LocalDate,
  // Erster Tag des nächsten Zeitraums (Zeitzone des Users)
  resetsOn: LocalDate
});

export const QuestList = z.object({ data: z.array(QuestDto) });
export const QuestParams = z.object({ id: z.string().min(1).max(64) });
export const ClaimQuestResponse = z.object({ quest: QuestDto, progress: Progress });
