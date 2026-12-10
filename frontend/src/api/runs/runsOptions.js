import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import { mapActiveRun, mapDoneRun } from "./runsMappers";
import { getRunSync } from "./runsSync";
import { apiRequest } from "../client/api";

export const runsKeys = {
  all: ["runs"],
  active: ["runs", "active"],
  done: ["runs", "done"],
  taskHistory: (taskId) => ["runs", "done", "task", String(taskId)],
  // Mutation-Keys: der Erfolgsscreen findet darüber den Abschluss (useCompletionReward)
  start: ["runs", "start"],
  complete: ["runs", "complete"]
};

const JOURNAL_PAGE_SIZE = 20;

// GET /runs?status=active: laufende Tasks (Today-Tab).
// Tasks, deren Abschluss beim Start oder beim Eintreffen der Antwort unterwegs war, fehlen in der Liste:
// Der Server führt sie dann womöglich noch als aktiv, sie stünden sonst wieder in Today und ließen sich
// ein zweites Mal abschließen (doppelte LP).
export const createActiveRunsQueryOptions = () =>
  queryOptions({
    queryKey: runsKeys.active,
    queryFn: async ({ client } = {}) => {
      const completing = client ? getRunSync(client).completing : new Set();
      const completingAtStart = new Set(completing);
      const page = await apiRequest("/runs?status=active&limit=100");
      return (page?.data || [])
        .map(mapActiveRun)
        .filter((run) => !completingAtStart.has(String(run.id)) && !completing.has(String(run.id)));
    }
  });

// GET /runs?status=done: Journal, seitenweise per Cursor
export const createJournalQueryOptions = () =>
  infiniteQueryOptions({
    queryKey: runsKeys.done,
    queryFn: async ({ pageParam }) => {
      const cursor = pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : "";
      const page = await apiRequest(`/runs?status=done&limit=${JOURNAL_PAGE_SIZE}${cursor}`);
      return { entries: (page?.data || []).map(mapDoneRun), pagination: page?.pagination };
    },
    initialPageParam: null,
    getNextPageParam: (lastPage) => (lastPage?.pagination?.hasNextPage ? lastPage.pagination.nextCursor : undefined)
  });

// GET /runs?status=done&taskId=…: Historie eines Tasks (Detailseite, die letzten 50)
export const createTaskHistoryQueryOptions = (taskId) =>
  queryOptions({
    queryKey: runsKeys.taskHistory(taskId),
    queryFn: async () => {
      const page = await apiRequest(`/runs?status=done&taskId=${encodeURIComponent(taskId)}&limit=50`);
      return (page?.data || []).map(mapDoneRun);
    },
    enabled: Boolean(taskId)
  });
