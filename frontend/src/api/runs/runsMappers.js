// Backend-RunDto (GET /runs, POST /runs) → Formen der App

// Laufender Durchlauf → Task-Eintrag im Today-Tab (id = Task-ID, runId für den Abschluss)
export const mapActiveRun = (run) => ({
  id: run.task.id,
  runId: run.id,
  title: run.task.title,
  icon: run.task.icon,
  category: run.task.categories?.[0],
  startedAt: run.startedAt
});

// Erledigter Durchlauf → Journal-/Historieneintrag (Punkte, die der Server vergeben hat)
export const mapDoneRun = (run) => ({
  id: run.id,
  runId: run.id,
  taskId: run.task.id,
  title: run.task.title,
  icon: run.task.icon,
  time: run.completedAt,
  points: run.lifepointsAwarded ?? 0,
  type: "earn"
});
