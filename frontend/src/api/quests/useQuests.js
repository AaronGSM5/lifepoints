import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import useStore from "@/store/useStore";
import { triggerHaptic } from "@/utils/haptics";

import { mapQuest } from "./questsMappers";
import { createQuestsQueryOptions, questsKeys } from "./questsOptions";
import { apiRequest } from "../client/api";
import { mapProgress } from "../profile/profileMappers";
import { profileKeys } from "../profile/profileOptions";

// Quests mit Fortschritt aus dem Backend
export const useQuests = (options = {}) => useQuery({ ...createQuestsQueryOptions(), ...options });

// POST /quests/:id/claim: Belohnung einlösen. Die Antwort enthält die eingelöste Quest und den neuen Fortschritt;
// beides geht sofort in den Cache (Quest-Liste, LP im Toolbar), danach lädt die App vom Server nach.
// Die Antwort meldet keinen Levelaufstieg: er ergibt sich aus dem Level vor und nach dem Einlösen.
// Bei einem Fehler (schon eingelöst, nicht erfüllt, Zeitraum vorbei) gilt der Stand des Servers: Quests und
// GET /me neu laden, denn z. B. nach einem Einlösen auf einem anderen Gerät sind auch die LP im Cache veraltet.
export const useClaimQuest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: questsKeys.claim,
    mutationFn: (questId) =>
      apiRequest(`/quests/${encodeURIComponent(questId)}/claim`, { method: "POST", body: JSON.stringify({}) }),
    onSuccess: (result) => {
      if (result?.quest) {
        const claimed = mapQuest(result.quest);
        queryClient.setQueryData(questsKeys.all, (quests) =>
          quests ? quests.map((quest) => (quest.id === claimed.id ? claimed : quest)) : quests
        );
      }
      if (result?.progress) {
        const previousLevel = queryClient.getQueryData(profileKeys.me)?.level;
        queryClient.setQueryData(profileKeys.me, (profile) =>
          profile ? { ...profile, ...mapProgress(result.progress) } : profile
        );
        if (previousLevel != null && result.progress.level > previousLevel) {
          triggerHaptic("success");
          useStore.getState().setShowLevelUpModal(true);
        }
      }
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: questsKeys.all }),
        queryClient.invalidateQueries({ queryKey: profileKeys.me })
      ])
  });
};
