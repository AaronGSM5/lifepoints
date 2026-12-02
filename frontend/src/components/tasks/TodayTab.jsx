import React, { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { router } from "expo-router";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import ActiveTaskCard from "@/components/tasks/ActiveTaskCard";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";
import { tasksCatalog } from "@/constants/TasksCatalog";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useTaskActions } from "@/hooks/useTaskActions";
import { useTasks } from "@/hooks/useTasks";
import useStore from "@/store/useStore";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";
import { normalizeTask } from "@/utils/taskHelpers";

import AppButton from "../ui/AppButton";
import EmptyView from "../ui/EmptyView";

const TodayTab = ({ scrollY, onOpenQuestModal, onOpenCatalog }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation(["tasks"]);
  const { completeTask } = useTaskActions();
  const activeTaskIds = useStore((state) => state.activeTaskIds);
  const trackedTasks = useStore((state) => state.trackedTasks);
  const { isRefreshing, refreshTasks } = useTasks();

  // Getrackte Tasks aus dem Store (Snapshot) – Fallback für alte, nur per ID gespeicherte Einträge
  const myActiveTasks = useMemo(
    () =>
      activeTaskIds
        .map(
          (id) =>
            trackedTasks?.[String(id)] || normalizeTask(tasksCatalog.find((task) => String(task.id) === String(id)))
        )
        .filter(Boolean),
    [activeTaskIds, trackedTasks]
  );

  const listData = useMemo(() => [{ id: "active_tasks", type: "active_tasks" }], []);

  const getIconConfig = useCallback(
    (icon) =>
      icon && typeof icon === "object"
        ? icon
        : { name: icon || "checkmark", color: MyTheme.primaryAccent, bg: addOpacity(MyTheme.primaryAccent, 0.16) },
    [MyTheme]
  );

  const handleTaskFinished = useCallback(
    (task) => {
      // completeTask vergibt LP/XP und benachrichtigt das Quest-System selbst
      const completed = completeTask(task.id);
      if (!completed) return;

      triggerHaptic("success");
      router.push({
        pathname: "/task-completed",
        params: {
          title: completed.title,
          points: completed.lp,
          redirectUrl: "/(tabs)/tasks"
        }
      });
    },
    [completeTask]
  );

  const renderItem = useCallback(
    ({ item }) => {
      switch (item.type) {
        case "active_tasks":
          return (
            <View style={[styles.paddedContent, styles.topOffset]}>
              <SectionHeader
                title={t("Active Tasks")}
                rightIcon={<Icon name={"survey"} />}
                onRightPress={onOpenQuestModal}
              />
              {myActiveTasks.length === 0 ? (
                <>
                  <EmptyView
                    icon="flower"
                    iconColor={MyTheme.primaryAccent}
                    iconBgColor={addOpacity(MyTheme.primaryAccent, 0.16)}
                    iconSize={24}
                    title={t("No Active Tasks")}
                    description={t("common:EmptyTaskQuote1")}
                  />
                  {onOpenCatalog && <AppButton title={t("Browse tasks")} variant="outline" onPress={onOpenCatalog} />}
                </>
              ) : (
                <View style={styles.tasksList}>
                  {myActiveTasks.map((task, i) => (
                    <ActiveTaskCard
                      key={String(task.id)}
                      id={task.id}
                      title={task.title}
                      icon={getIconConfig(task.icon)}
                      progress={0}
                      isLoading={false}
                      initialExpanded={i === 0}
                      onAction={() => handleTaskFinished(task)}
                    />
                  ))}
                </View>
              )}
            </View>
          );
        default:
          return null;
      }
    },
    [onOpenQuestModal, onOpenCatalog, myActiveTasks, MyTheme, t, styles, getIconConfig, handleTaskFinished]
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      data={listData}
      keyExtractor={(item) => item.id.toString()}
      renderItem={renderItem}
      onRefresh={refreshTasks}
      refreshing={isRefreshing}
      withTopPadding={false}
    />
  );
};

const getStyles = () =>
  StyleSheet.create({
    paddedContent: {
      paddingHorizontal: Spacing.md
    },
    topOffset: {
      // Der Segment-Switch liegt im Layout-Fluss (SegmentedTabScreen), daher nur der normale Abstand
      marginTop: Spacing.md
    },
    tasksList: {
      gap: Spacing.md,
      marginBottom: Spacing.md
    }
  });

export default TodayTab;
