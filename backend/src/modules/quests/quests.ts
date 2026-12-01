import type { Db, Tx } from "../../db/client.js";
import { addDays, toLocalDate } from "../../lib/dates.js";
import { err, ok, type Result } from "../../lib/result.js";
import Points, { type Balance } from "../points/index.js";
import Runs from "../runs/index.js";
import { evaluateQuest, findQuest, periodStart, questIdempotencyKey, type QuestProgress, QUESTS } from "./catalog.js";

type QuestUser = { readonly id: string; readonly timezone: string };

const earliestStart = (today: string): string =>
  QUESTS.map((q) => periodStart(q.period, today)).reduce((a, b) => (a < b ? a : b), today);

// Der Fortschritt wird aus den erledigten Durchläufen berechnet, nicht gespeichert:
// so gibt es keinen Reset-Job, und Daily/Weekly richten sich nach dem Kalender in der Zeitzone des Users.
export const listQuests = async (db: Db, user: QuestUser, now: Date): Promise<readonly QuestProgress[]> => {
  const today = toLocalDate(now, user.timezone);
  const byDay = await Runs.completionsByDay(db, user.id, earliestStart(today), today);
  const keys = QUESTS.map((q) => questIdempotencyKey(user.id, q.id, periodStart(q.period, today)));
  const claimed = await Points.existingKeys(db, keys);
  return QUESTS.map((q, i) => evaluateQuest(q, today, byDay, claimed.has(keys[i]!)));
};

export type ClaimError = "quest_not_found" | "quest_not_completed" | "quest_already_claimed";

export const claimQuest = async (
  tx: Tx,
  user: QuestUser,
  now: Date,
  questId: string
): Promise<Result<{ readonly quest: QuestProgress; readonly balance: Balance }, ClaimError>> => {
  const quest = findQuest(questId);
  if (!quest) return err("quest_not_found");
  await Points.lockAccount(tx, user.id);
  const today = toLocalDate(now, user.timezone);
  const start = periodStart(quest.period, today);
  const byDay = await Runs.completionsByDay(tx, user.id, start, today);
  const state = evaluateQuest(quest, today, byDay, false);
  if (!state.completed) return err("quest_not_completed");
  const credited = await Points.credit(tx, {
    userId: user.id,
    amount: quest.reward,
    kind: "quest_reward",
    refId: quest.id,
    idempotencyKey: questIdempotencyKey(user.id, quest.id, start),
    breakdown: { questId: quest.id, period: quest.period, periodStart: start },
    occurredAt: now
  });
  if (!credited.ok) return err("quest_already_claimed");
  return ok({ quest: { ...state, claimed: true }, balance: credited.value.balance });
};

export const resetsOn = (q: QuestProgress): string => addDays(q.periodStart, q.quest.period === "day" ? 1 : 7);
