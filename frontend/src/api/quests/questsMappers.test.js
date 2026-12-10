import { groupQuestsByPeriod, mapQuest } from "./questsMappers";

const dto = (overrides = {}) => ({
  id: "q_daily_01",
  title: "Erledige 2 Tasks",
  period: "day",
  trigger: "TASK_COMPLETED",
  target: 2,
  progress: 1,
  reward: 50,
  completed: false,
  claimed: false,
  periodStart: "2026-12-10",
  resetsOn: "2026-12-11",
  ...overrides
});

describe("questsMappers", () => {
  it("maps a QuestDto to the shape of the QuestModal", () => {
    expect(mapQuest(dto())).toEqual({
      id: "q_daily_01",
      title: "Erledige 2 Tasks",
      period: "day",
      target: 2,
      currentProgress: 1,
      points: 50,
      completed: false,
      collected: false,
      periodStart: "2026-12-10",
      resetsOn: "2026-12-11"
    });
  });

  it("takes completed and claimed from the server", () => {
    const quest = mapQuest(dto({ progress: 2, completed: true, claimed: true }));
    expect(quest.completed).toBe(true);
    expect(quest.collected).toBe(true);
  });

  it("groups quests into the today and week tabs", () => {
    const daily = mapQuest(dto());
    const weekly = mapQuest(dto({ id: "q_weekly_03", period: "week", target: 3, reward: 300 }));
    expect(groupQuestsByPeriod([daily, weekly])).toEqual({ today: [daily], week: [weekly] });
    expect(groupQuestsByPeriod()).toEqual({ today: [], week: [] });
  });
});
