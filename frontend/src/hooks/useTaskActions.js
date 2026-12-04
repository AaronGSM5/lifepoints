import { useCallback } from "react";

import { apiRequest } from "@/api/client/api";
import { useCompleteRun, useStartRun } from "@/api/runs/useRunMutations";
import { isServerId } from "@/api/tasks/tasksMappers";
import useStore from "@/store/useStore";

const warn = (action) => (error) =>
  console.warn(`Task konnte nicht mit dem Backend synchronisiert werden (${action}):`, error?.code || error?.message);

// Läuft der Task im Backend schon (409 task_already_active, z. B. nach Neuinstallation oder von einem
// anderen Gerät), übernehmen wir den vorhandenen Durchlauf statt die Run-ID zu verlieren.
const findActiveRunId = async (taskId) => {
  const page = await apiRequest(`/runs?status=active&taskId=${encodeURIComponent(taskId)}&limit=1`);
  return page?.data?.[0]?.id ?? null;
};

// Run-ID unbekannt oder ungültig: der Server schließt den aktiven Durchlauf ab oder legt einen erledigten an
const RUN_GONE = new Set(["run_not_found", "run_not_active"]);

// Tracken und Abschließen von Tasks: Der Store aktualisiert die Oberfläche sofort (LP, XP, Quests),
// Tasks aus dem Backend-Katalog (UUID) werden zusätzlich als Durchlauf (POST /runs) gespeichert.
export const useTaskActions = () => {
  const trackTaskLocal = useStore((state) => state.trackTask);
  const completeTaskLocal = useStore((state) => state.completeTask);
  const setTaskRunId = useStore((state) => state.setTaskRunId);
  const { mutate: startRun } = useStartRun();
  const { mutate: completeRun } = useCompleteRun();

  const trackTask = useCallback(
    (task) => {
      trackTaskLocal(task);
      const taskId = task?.id;
      if (!isServerId(taskId)) return;
      startRun(
        { taskId },
        {
          onSuccess: (result) => setTaskRunId(taskId, result.run.id),
          onError: (error) => {
            if (error?.code !== "task_already_active") return warn("starten")(error);
            findActiveRunId(taskId)
              .then((runId) => runId && setTaskRunId(taskId, runId))
              .catch(warn("starten"));
          }
        }
      );
    },
    [trackTaskLocal, startRun, setTaskRunId]
  );

  // Akzeptiert ein Task-Objekt oder eine ID; gibt den abgeschlossenen Task zurück (oder null)
  const completeTask = useCallback(
    (taskOrId) => {
      const taskId = typeof taskOrId === "object" ? taskOrId?.id : taskOrId;
      const runId = useStore.getState().trackedTasks?.[String(taskId)]?.runId;
      const completed = completeTaskLocal(taskOrId);
      if (!completed || !isServerId(completed.id)) return completed;

      // Nicht gestartet (Insta-Track), Start noch unterwegs oder fehlgeschlagen: Der Server schließt einen
      // bereits aktiven Durchlauf ab oder legt direkt einen erledigten an (kein 409 mehr).
      const instaComplete = () =>
        startRun({ taskId: completed.id, complete: true }, { onError: warn("abschließen") });

      if (runId) {
        completeRun(
          { runId },
          {
            onError: (error) => (RUN_GONE.has(error?.code) ? instaComplete() : warn("abschließen")(error))
          }
        );
      } else {
        instaComplete();
      }
      return completed;
    },
    [completeTaskLocal, completeRun, startRun]
  );

  return { trackTask, completeTask };
};
