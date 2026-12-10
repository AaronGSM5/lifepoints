import { useMemo } from "react";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { createActiveRunsQueryOptions, createJournalQueryOptions, createTaskHistoryQueryOptions } from "./runsOptions";
import { isServerId } from "../tasks/tasksMappers";

// Laufende Tasks aus dem Backend
export const useActiveRuns = () => useQuery(createActiveRunsQueryOptions());

// Journal: alle Seiten zu einer Liste zusammengeführt, neueste Abschlüsse zuerst
export const useJournal = () => {
  const query = useInfiniteQuery(createJournalQueryOptions());
  const entries = useMemo(
    () =>
      (query.data?.pages || [])
        .flatMap((page) => page.entries)
        .sort((a, b) => new Date(b.time) - new Date(a.time)),
    [query.data]
  );
  return { ...query, entries };
};

// Historie eines Tasks (nur Backend-Tasks mit UUID)
export const useTaskHistory = (taskId) =>
  useQuery({ ...createTaskHistoryQueryOptions(taskId), enabled: isServerId(taskId) });
