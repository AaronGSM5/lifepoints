import { useCallback } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { runsKeys } from "@/api/runs/runsOptions";
import { useCompleteRun, useStartRun } from "@/api/runs/useRunMutations";
import { isServerId } from "@/api/tasks/tasksMappers";
import useStore from "@/store/useStore";
import { normalizeTask } from "@/utils/taskHelpers";

const warn = (action) => (error) =>
  console.warn(`Task konnte nicht mit dem Backend synchronisiert werden (${action}):`, error?.code || error?.message);

// Kennung eines Abschlusses: Der Erfolgsscreen liest damit die Belohnung aus der passenden Mutation
const createCompletionRef = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// Run-ID unbekannt oder ungültig: der Server schließt den aktiven Durchlauf ab oder legt einen erledigten an
const RUN_GONE = new Set(["run_not_found", "run_not_active"]);

// Tracken und Abschließen von Tasks. Laufende Tasks sind die aktiven Durchläufe im Backend (GET /runs?status=active):
// Der Today-Tab ändert sich sofort (Cache), danach lädt die App vom Server nach. LP, XP und Level vergibt der Server
// (useRunMutations), das Journal kommt aus GET /runs?status=done.
// Folgeschritte (Ersatz-Abschluss, Fehlerbehandlung) hängen am Promise von mutateAsync, nicht an den
// Callbacks von mutate(): Die laufen nicht mehr, sobald der Screen weg ist (z. B. Task-Detail nach
// router.replace/back), und der Abschluss käme dann nie beim Server an.
export const useTaskActions = () => {
  const queryClient = useQueryClient();
  const { mutateAsync: startRun } = useStartRun();
  const { mutateAsync: completeRun } = useCompleteRun();

  const getActiveRuns = useCallback(() => queryClient.getQueryData(runsKeys.active) || [], [queryClient]);
  // Laufendes Nachladen abbrechen, damit es den sofort geänderten Stand nicht mit einem alten überschreibt
  const setActiveRuns = useCallback(
    (update) => {
      queryClient.cancelQueries({ queryKey: runsKeys.active });
      queryClient.setQueryData(runsKeys.active, (runs) => update(runs || []));
    },
    [queryClient]
  );
  const refreshActiveRuns = useCallback(
    () => queryClient.invalidateQueries({ queryKey: runsKeys.active }),
    [queryClient]
  );

  const trackTask = useCallback(
    (taskOrObject) => {
      const task = normalizeTask(taskOrObject);
      if (!task || !isServerId(task.id)) return;
      if (getActiveRuns().some((run) => run.id === task.id)) return;

      // Sofort im Today-Tab, die Run-ID kommt mit der Antwort
      setActiveRuns((runs) => [{ ...task, runId: null }, ...runs]);
      startRun({ taskId: task.id }).catch((error) => {
        // Läuft schon (z. B. von einem anderen Gerät): der Server hat den Durchlauf, er kommt beim Nachladen
        if (error?.code !== "task_already_active") {
          warn("starten")(error);
          setActiveRuns((runs) => runs.filter((run) => run.id !== task.id || run.runId));
        }
        refreshActiveRuns();
      });
    },
    [getActiveRuns, setActiveRuns, startRun, refreshActiveRuns]
  );

  // Akzeptiert ein Task-Objekt oder die ID eines laufenden Tasks; gibt den abgeschlossenen Task mit
  // `completionRef` für den Erfolgsscreen zurück (oder null, wenn er nicht bekannt ist)
  const completeTask = useCallback(
    (taskOrId) => {
      const taskId = typeof taskOrId === "object" ? taskOrId?.id : taskOrId;
      const activeRun = getActiveRuns().find((run) => String(run.id) === String(taskId));
      const task = activeRun || normalizeTask(taskOrId);
      if (!task || !isServerId(task.id)) return null;

      const completionRef = createCompletionRef();
      setActiveRuns((runs) => runs.filter((run) => run.id !== task.id));
      // Quests laufen bis zur Anbindung von GET /quests noch lokal
      useStore.getState().notifyQuestSystem?.("TASK_COMPLETED", { category: task.category });

      const onError = (error) => {
        warn("abschließen")(error);
        refreshActiveRuns();
      };
      // Ohne bekannte Run-ID (Insta-Track, Start noch unterwegs): der Server schließt einen aktiven Durchlauf ab
      // oder legt direkt einen erledigten an
      const instaComplete = () => startRun({ taskId: task.id, complete: true, completionRef }).catch(onError);

      if (activeRun?.runId) {
        completeRun({ runId: activeRun.runId, completionRef }).catch((error) =>
          RUN_GONE.has(error?.code) ? instaComplete() : onError(error)
        );
      } else {
        instaComplete();
      }
      return { ...task, completionRef };
    },
    [getActiveRuns, setActiveRuns, completeRun, startRun, refreshActiveRuns]
  );

  return { trackTask, completeTask };
};
