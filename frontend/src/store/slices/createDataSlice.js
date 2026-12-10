import { buildTaskActivity, normalizeTask } from '@/utils/taskHelpers';

// Task-Objekt (aus GET /tasks) → normalisiert; ID → getrackter Snapshot
const resolveTask = (taskOrId, trackedTasks = {}) => {
  if (taskOrId && typeof taskOrId === "object") return normalizeTask(taskOrId);
  if (taskOrId === undefined || taskOrId === null) return null;

  return trackedTasks?.[String(taskOrId)] || null;
};

// Logout: Journal und Tasks des Kontos verwerfen
export const getDataResetState = () => ({
  activities: [],
  activeTaskIds: [],
  completedTaskIds: [],
  trackedTasks: {}
});

export const createDataSlice = (set, get) => ({
  activities: [],
  activeTaskIds: [],
  completedTaskIds: [],
  // Snapshots getrackter Tasks (id → normalisierter Task)
  trackedTasks: {},

  // Akzeptiert ein Task-Objekt oder die ID eines getrackten Tasks
  trackTask: (taskOrId) => set((state) => {
    const snapshot = resolveTask(taskOrId, state.trackedTasks);
    const taskId = snapshot?.id ?? taskOrId;

    if (state.activeTaskIds.some(id => String(id) === String(taskId))) return state;

    return {
      activeTaskIds: [taskId, ...state.activeTaskIds],
      trackedTasks: snapshot ? { ...state.trackedTasks, [String(taskId)]: snapshot } : state.trackedTasks
    };
  }),

  // Abschluss eines Tasks im Store: Activity und Quest-Fortschritt. LP, XP und Level vergibt der Server
  // (POST /runs, useTaskActions); die App übernimmt sie aus der Antwort bzw. aus GET /me.
  // Gibt den abgeschlossenen Task zurück (oder null, wenn er nicht gefunden wurde).
  completeTask: (taskOrId) => {
    const task = resolveTask(taskOrId, get().trackedTasks);
    if (!task) return null;

    const taskKey = String(task.id);
    const newActivity = buildTaskActivity(task, task.lp);

    set((state) => {
      const { [taskKey]: _removed, ...remainingTracked } = state.trackedTasks || {};
      return {
        activeTaskIds: state.activeTaskIds.filter(id => String(id) !== taskKey),
        trackedTasks: remainingTracked,
        completedTaskIds: [...state.completedTaskIds, task.id],
        activities: [newActivity, ...state.activities].slice(0, 100),
      };
    });

    const { notifyQuestSystem } = get();
    if (notifyQuestSystem) notifyQuestSystem("TASK_COMPLETED", { category: task.category });

    return task;
  },

  // Merkt sich den Durchlauf im Backend (POST /runs), damit der Abschluss ihn beenden kann
  setTaskRunId: (taskId, runId) => set((state) => {
    const snapshot = state.trackedTasks?.[String(taskId)];
    if (!snapshot) return state;
    return { trackedTasks: { ...state.trackedTasks, [String(taskId)]: { ...snapshot, runId } } };
  }),

  cancelTask: (taskId) => set((state) => {
    const { [String(taskId)]: _removed, ...remainingTracked } = state.trackedTasks || {};
    return {
      activeTaskIds: state.activeTaskIds.filter(id => String(id) !== String(taskId)),
      trackedTasks: remainingTracked
    };
  })
});