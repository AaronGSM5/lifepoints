import { useCallback, useMemo } from "react";

import { useRouter } from "expo-router";

import { useTasks } from "@/api/tasks/useTasks";
import { useTaskActions } from "@/hooks/useTaskActions";
import useStore from "@/store/useStore";
import { triggerHaptic } from "@/utils/haptics";

import { countCompletions, groupByCategory } from "./catalogHelpers";

const EMPTY_TASKS = [];

/**
 * Gemeinsame Daten und Aktionen aller Katalog-Varianten: Tasks aus GET /tasks, Kategorien,
 * Tracking-Status aus dem Store und die drei Aktionen Details, Tracken und Insta-Track.
 */
export const useCatalog = ({ onOpenInstaTracking } = {}) => {
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useTasks();
  const tasks = data ?? EMPTY_TASKS;
  const trackedTasks = useStore((state) => state.trackedTasks);
  const completedTaskIds = useStore((state) => state.completedTaskIds);
  const showInstaTrackingModal = useStore((state) => state.showInstaTrackingModal);
  const { trackTask, completeTask } = useTaskActions();

  const groups = useMemo(() => groupByCategory(tasks), [tasks]);
  const trackedIds = useMemo(() => new Set(Object.keys(trackedTasks ?? {})), [trackedTasks]);
  const completedCounts = useMemo(() => countCompletions(completedTaskIds), [completedTaskIds]);

  const openTask = useCallback((task) => router.push(`/task/${task.id}`), [router]);

  const track = useCallback(
    (task) => {
      if (trackedIds.has(String(task.id))) return;
      trackTask(task);
      triggerHaptic("success");
    },
    [trackTask, trackedIds]
  );

  // Sofort erledigen: mit Bestätigungs-Modal (falls nicht abgeschaltet), sonst direkt zum Erfolgsscreen
  const instaTrack = useCallback(
    (task) => {
      if (showInstaTrackingModal && onOpenInstaTracking) {
        onOpenInstaTracking(task);
        return;
      }
      const completed = completeTask(task);
      if (!completed) return;
      triggerHaptic("success");
      router.push({
        pathname: "/task-completed",
        params: { title: completed.title, points: completed.lp, redirectUrl: "/(tabs)/tasks" }
      });
    },
    [showInstaTrackingModal, onOpenInstaTracking, completeTask, router]
  );

  const isTracked = useCallback((task) => trackedIds.has(String(task?.id)), [trackedIds]);
  const completionCount = useCallback((task) => completedCounts[String(task?.id)] ?? 0, [completedCounts]);

  return {
    tasks,
    groups,
    isLoading,
    isError,
    refetch,
    trackedIds,
    completedCounts,
    isTracked,
    completionCount,
    openTask,
    track,
    instaTrack
  };
};
