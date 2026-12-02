import { useCallback } from "react";

import { useCompleteRun, useStartRun } from "@/api/runs/useRunMutations";
import { isServerId } from "@/api/tasks/tasksMappers";
import useStore from "@/store/useStore";

const warn = (action) => (error) =>
  console.warn(`Task konnte nicht mit dem Backend synchronisiert werden (${action}):`, error?.code || error?.message);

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
          onError: warn("starten")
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

      if (runId) {
        completeRun({ runId }, { onError: warn("abschließen") });
      } else {
        // Nicht gestartet (Insta-Track) oder Start fehlgeschlagen: sofort abgeschlossen anlegen
        startRun({ taskId: completed.id, complete: true }, { onError: warn("abschließen") });
      }
      return completed;
    },
    [completeTaskLocal, completeRun, startRun]
  );

  return { trackTask, completeTask };
};
