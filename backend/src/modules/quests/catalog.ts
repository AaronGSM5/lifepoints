import { type LocalDate, startOfWeek } from "../../lib/dates.js";

// Quest-Katalog (MVP: nur Quests mit automatischem Trigger TASK_COMPLETED).
// Die App lädt die Quests nur über GET /quests (frontend/src/api/quests/), sie hat keinen eigenen Katalog.
export type QuestPeriod = "day" | "week";

export type QuestDefinition = {
  readonly id: string;
  readonly period: QuestPeriod;
  readonly trigger: "TASK_COMPLETED";
  readonly target: number;
  readonly reward: number;
  readonly title: { readonly de: string; readonly en: string };
};

export const QUESTS: readonly QuestDefinition[] = [
  {
    id: "q_daily_01",
    period: "day",
    trigger: "TASK_COMPLETED",
    target: 2,
    reward: 50,
    title: { de: "Erledige 2 Tasks", en: "Log 2 tasks" }
  },
  {
    id: "q_weekly_03",
    period: "week",
    trigger: "TASK_COMPLETED",
    target: 3,
    reward: 300,
    title: { de: "Erledige 3 Tasks", en: "Complete 3 tasks" }
  }
];

export const findQuest = (id: string): QuestDefinition | undefined => QUESTS.find((q) => q.id === id);

// Erster Tag des laufenden Zeitraums; dient zugleich als Schlüssel, damit jede Quest pro Zeitraum nur einmal einlösbar ist.
export const periodStart = (period: QuestPeriod, today: LocalDate): LocalDate =>
  period === "day" ? today : startOfWeek(today);

export type QuestProgress = {
  readonly quest: QuestDefinition;
  readonly periodStart: LocalDate;
  readonly progress: number;
  readonly completed: boolean;
  readonly claimed: boolean;
};

export const evaluateQuest = (
  quest: QuestDefinition,
  today: LocalDate,
  completionsByDay: ReadonlyMap<LocalDate, number>,
  claimed: boolean
): QuestProgress => {
  const start = periodStart(quest.period, today);
  let count = 0;
  for (const [day, n] of completionsByDay) if (day >= start && day <= today) count += n;
  const progress = Math.min(count, quest.target);
  return { quest, periodStart: start, progress, completed: count >= quest.target, claimed };
};

export const questIdempotencyKey = (userId: string, questId: string, start: LocalDate): string =>
  `quest:${userId}:${questId}:${start}`;
