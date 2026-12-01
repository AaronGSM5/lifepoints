// Öffentliche Schnittstelle des Moduls quests (Daily- und Weekly-Quests mit Trigger TASK_COMPLETED).
import { findQuest, QUESTS } from "./catalog.js";
import { claimQuest, listQuests, resetsOn } from "./quests.js";

export type { QuestDefinition, QuestProgress } from "./catalog.js";
export type { ClaimError } from "./quests.js";

export default { QUESTS, findQuest, listQuests, claimQuest, resetsOn };
