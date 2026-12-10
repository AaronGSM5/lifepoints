import { useMutation, useQueryClient } from "@tanstack/react-query";

import useStore from "@/store/useStore";
import { triggerHaptic } from "@/utils/haptics";

import { runsKeys } from "./runsOptions";
import { getRunSync } from "./runsSync";
import { apiRequest } from "../client/api";
import { mapProgress } from "../profile/profileMappers";
import { profileKeys } from "../profile/profileOptions";
import { questsKeys } from "../quests/questsOptions";

// Belohnung vom Server übernehmen: neuer Fortschritt sofort im Profil-Cache (LP im Toolbar, Level, XP),
// bei einem Levelaufstieg das LevelUp-Modal. Danach GET /me neu laden (Zähler, Streak-Details).
// Ein Abschluss (Antwort mit reward) zählt für die Quests: GET /quests neu laden.
const useApplyRunResult = () => {
  const queryClient = useQueryClient();
  return (result) => {
    const reward = result?.reward;
    if (reward?.progress) {
      queryClient.setQueryData(profileKeys.me, (profile) =>
        profile ? { ...profile, ...mapProgress(reward.progress) } : profile
      );
    }
    if (reward?.leveledUp) {
      triggerHaptic("success");
      useStore.getState().setShowLevelUpModal(true);
    }
    queryClient.invalidateQueries({ queryKey: runsKeys.all });
    queryClient.invalidateQueries({ queryKey: profileKeys.me });
    if (reward) queryClient.invalidateQueries({ queryKey: questsKeys.all });
  };
};

// Gestarteter Durchlauf (ohne Abschluss): Run-ID direkt in den Eintrag im Today-Tab schreiben, kein Nachladen.
// Ein GET /runs?status=active direkt nach dem Start könnte einen Task zurückbringen, dessen Abschluss gerade
// unterwegs ist. Nachgeladen wird nur, wenn der Eintrag fehlt und kein Abschluss für den Task läuft.
const useApplyStartedRun = () => {
  const queryClient = useQueryClient();
  return (result, taskId) => {
    const key = String(taskId);
    if (getRunSync(queryClient).completing.has(key)) return;

    const runs = queryClient.getQueryData(runsKeys.active);
    const runId = result?.run?.id;
    if (!runId || !runs?.some((run) => String(run.id) === key)) {
      queryClient.invalidateQueries({ queryKey: runsKeys.active });
      return;
    }
    queryClient.setQueryData(runsKeys.active, (current) =>
      current?.map((run) => (String(run.id) === key && !run.runId ? { ...run, runId } : run))
    );
  };
};

// POST /runs: Task starten; mit complete: true sofort abschließen (Insta-Track).
// `completionRef` (optional) kennzeichnet den Abschluss für den Erfolgsscreen und geht nicht an den Server.
export const useStartRun = () => {
  const applyRunResult = useApplyRunResult();
  const applyStartedRun = useApplyStartedRun();
  return useMutation({
    mutationKey: runsKeys.start,
    mutationFn: ({ taskId, complete = false }) =>
      apiRequest("/runs", { method: "POST", body: JSON.stringify({ taskId, complete }) }),
    onSuccess: (result, variables) =>
      variables?.complete ? applyRunResult(result) : applyStartedRun(result, variables?.taskId)
  });
};

// POST /runs/:id/complete (`completionRef` wie bei useStartRun)
export const useCompleteRun = () => {
  const applyRunResult = useApplyRunResult();
  return useMutation({
    mutationKey: runsKeys.complete,
    mutationFn: ({ runId }) => apiRequest(`/runs/${runId}/complete`, { method: "POST", body: JSON.stringify({}) }),
    onSuccess: applyRunResult
  });
};
