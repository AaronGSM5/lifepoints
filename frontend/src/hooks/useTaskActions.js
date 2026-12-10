import { useCallback } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { runsKeys } from "@/api/runs/runsOptions";
import { getRunSync } from "@/api/runs/runsSync";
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
// Der Today-Tab ändert sich sofort (Cache), die Run-ID schreibt die Antwort auf den Start hinein (useStartRun).
// LP, XP und Level vergibt der Server (useRunMutations), das Journal kommt aus GET /runs?status=done, der
// Quest-Fortschritt aus GET /quests.
// Folgeschritte (Warten auf den Start, Ersatz-Abschluss, Fehlerbehandlung) hängen am Promise von mutateAsync,
// nicht an den Callbacks von mutate(): Die laufen nicht mehr, sobald der Screen weg ist (z. B. Task-Detail nach
// router.replace/back), und der Abschluss käme dann nie beim Server an.
export const useTaskActions = () => {
  const queryClient = useQueryClient();
  const { mutateAsync: startRun } = useStartRun();
  const { mutateAsync: completeRun } = useCompleteRun();

  const getActiveRuns = useCallback(() => queryClient.getQueryData(runsKeys.active) || [], [queryClient]);
  // Laufendes Nachladen abbrechen, damit es den sofort geänderten Stand nicht mit einem alten überschreibt.
  // `update` bekommt undefined, solange nichts im Cache liegt; gibt es undefined zurück, bleibt der Cache leer
  // (z. B. nach einem Logout: clearLocalSession hat den Cache geleert, ein später Fehler legt ihn nicht neu an).
  const setActiveRuns = useCallback(
    (update) => {
      queryClient.cancelQueries({ queryKey: runsKeys.active });
      queryClient.setQueryData(runsKeys.active, update);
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
      const key = String(task.id);
      const sync = getRunSync(queryClient);
      if (sync.pendingStarts.has(key) || getActiveRuns().some((run) => String(run.id) === key)) return;

      // Sofort im Today-Tab, die Run-ID kommt mit der Antwort
      setActiveRuns((runs) => [{ ...task, runId: null }, ...(runs || [])]);
      useStore.getState().setTrackError(null);

      const start = startRun({ taskId: task.id }).then(
        (result) => result?.run?.id ?? null,
        (error) => {
          // Läuft gerade ein Abschluss für diesen Task, übernimmt er (Insta-Abschluss) und lädt selbst nach
          if (sync.completing.has(key)) return null;
          // Läuft schon (z. B. von einem anderen Gerät): der Server hat den Durchlauf, er kommt beim Nachladen
          if (error?.code !== "task_already_active") {
            warn("starten")(error);
            setActiveRuns((runs) => runs?.filter((run) => String(run.id) !== key || run.runId));
            // 401: Die Session ist schon verworfen, der Hinweis gehörte zum alten Konto
            if (error?.status !== 401) useStore.getState().setTrackError({ title: task.title });
          }
          refreshActiveRuns();
          return null;
        }
      );
      sync.pendingStarts.set(key, start);
      start.finally(() => {
        if (sync.pendingStarts.get(key) === start) sync.pendingStarts.delete(key);
      });
    },
    [queryClient, getActiveRuns, setActiveRuns, startRun, refreshActiveRuns]
  );

  // Akzeptiert ein Task-Objekt oder die ID eines laufenden Tasks; gibt den abgeschlossenen Task mit
  // `completionRef` für den Erfolgsscreen zurück (oder null, wenn er nicht bekannt ist)
  const completeTask = useCallback(
    (taskOrId) => {
      const taskId = typeof taskOrId === "object" ? taskOrId?.id : taskOrId;
      const activeRun = getActiveRuns().find((run) => String(run.id) === String(taskId));
      const task = activeRun || normalizeTask(taskOrId);
      if (!task || !isServerId(task.id)) return null;

      const key = String(task.id);
      const sync = getRunSync(queryClient);
      // Abschluss für diesen Task schon unterwegs (Doppeltipp): kein zweiter Abschluss, keine doppelten LP
      if (sync.completing.has(key)) return null;
      const completionRef = createCompletionRef();
      sync.completing.add(key);
      sync.pendingCompletions.add(completionRef);
      setActiveRuns((runs) => runs?.filter((run) => String(run.id) !== key));

      const onError = (error) => {
        warn("abschließen")(error);
        // Erst freigeben, dann nachladen: Das Nachladen soll den Task wieder in Today zeigen
        sync.completing.delete(key);
        refreshActiveRuns();
      };
      // Ohne bekannte Run-ID (Insta-Track, Start fehlgeschlagen): der Server schließt einen aktiven Durchlauf ab
      // oder legt direkt einen erledigten an
      const instaComplete = () => startRun({ taskId: task.id, complete: true, completionRef }).catch(onError);
      const completeWith = (runId) =>
        runId
          ? completeRun({ runId, completionRef }).catch((error) =>
              RUN_GONE.has(error?.code) ? instaComplete() : onError(error)
            )
          : instaComplete();

      // Start noch unterwegs: auf seine Run-ID warten. Zwei parallele POST /runs könnten sonst in falscher
      // Reihenfolge beim Server ankommen; der Start legte dann nach dem Abschluss einen neuen aktiven Durchlauf an.
      const runIdReady = activeRun?.runId
        ? Promise.resolve(activeRun.runId)
        : (sync.pendingStarts.get(key) ?? Promise.resolve(null));
      runIdReady.then(completeWith).finally(() => {
        sync.completing.delete(key);
        sync.pendingCompletions.delete(completionRef);
      });

      return { ...task, completionRef };
    },
    [queryClient, getActiveRuns, setActiveRuns, completeRun, startRun, refreshActiveRuns]
  );

  return { trackTask, completeTask };
};
