import { queryOptions } from "@tanstack/react-query";

import { mapQuest } from "./questsMappers";
import { apiRequest } from "../client/api";

export const questsKeys = {
  all: ["quests"],
  // Mutation-Key
  claim: ["quests", "claim"]
};

// GET /quests: Daily- und Weekly-Quests mit Fortschritt (Zeitraum nach Kalender des Users, Reset durch den Server)
export const createQuestsQueryOptions = () =>
  queryOptions({
    queryKey: questsKeys.all,
    queryFn: async () => {
      const page = await apiRequest("/quests");
      return (page?.data || []).map(mapQuest);
    }
  });
