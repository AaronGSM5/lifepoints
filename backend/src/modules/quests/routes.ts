import { ErrorBody } from "../../contracts/common.js";
import { ClaimQuestResponse, QuestList, QuestParams } from "../../contracts/quests.js";
import { withResultTransaction } from "../../db/client.js";
import type { App, Deps } from "../../http/deps.js";
import { errorResponses, sendError } from "../../http/errors.js";
import { toLocalDate } from "../../lib/dates.js";
import Progression from "../progression/index.js";
import type { QuestProgress } from "./index.js";
import Quests from "./index.js";

const toQuestDto = (q: QuestProgress, lang: "de" | "en") => ({
  id: q.quest.id,
  title: q.quest.title[lang],
  period: q.quest.period,
  trigger: q.quest.trigger,
  target: q.quest.target,
  progress: q.progress,
  reward: q.quest.reward,
  completed: q.completed,
  claimed: q.claimed,
  periodStart: q.periodStart,
  resetsOn: Quests.resetsOn(q)
});

export const questRoutes = (app: App, deps: Deps): void => {
  app.get(
    "/quests",
    {
      schema: {
        tags: ["quests"],
        summary: "Daily- und Weekly-Quests mit Fortschritt",
        response: { 200: QuestList, ...errorResponses(ErrorBody) }
      }
    },
    async (req) => {
      const quests = await Quests.listQuests(deps.database.db, req.user, deps.now());
      return { data: quests.map((q) => toQuestDto(q, req.user.language)) };
    }
  );

  app.post(
    "/quests/:id/claim",
    {
      schema: {
        tags: ["quests"],
        summary: "Belohnung einer erfüllten Quest einlösen",
        params: QuestParams,
        response: { 200: ClaimQuestResponse, ...errorResponses(ErrorBody) }
      }
    },
    async (req, reply) => {
      const now = deps.now();
      const result = await withResultTransaction(deps.database, (tx) =>
        Quests.claimQuest(tx, req.user, now, req.params.id)
      );
      if (!result.ok) return sendError(reply, result.error);
      const { quest, balance } = result.value;
      const streak = await Progression.getStreakState(deps.database.db, req.user.id);
      return {
        quest: toQuestDto(quest, req.user.language),
        progress: {
          lifepoints: balance.lifepoints,
          totalEarnedLifepoints: balance.totalEarnedLifepoints,
          ...Progression.levelFromTotal(balance.totalEarnedLifepoints),
          streak: Progression.currentStreak(streak, toLocalDate(now, req.user.timezone))
        }
      };
    }
  );
};
