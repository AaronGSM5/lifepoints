// Backend-QuestDto (GET /quests, POST /quests/:id/claim) → Form der App (QuestModal, QuestItem)
export const mapQuest = (quest) => ({
  id: quest.id,
  // Titel kommt schon übersetzt in der Sprache des Users
  title: quest.title,
  period: quest.period,
  target: quest.target,
  currentProgress: quest.progress,
  points: quest.reward,
  completed: quest.completed,
  collected: quest.claimed,
  periodStart: quest.periodStart,
  resetsOn: quest.resetsOn
});

// Tabs im QuestModal: „Heute“ = Tages-Quests, „Diese Woche“ = Wochen-Quests
export const groupQuestsByPeriod = (quests = []) => ({
  today: quests.filter((quest) => quest.period === "day"),
  week: quests.filter((quest) => quest.period === "week")
});
