import React, { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { router } from "expo-router";

import { useMyProfile } from "@/api/profile/useMyProfile";
import { isServerId } from "@/api/tasks/tasksMappers";
import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import ActiveTaskCard from "@/components/tasks/ActiveTaskCard";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useTaskActions } from "@/hooks/useTaskActions";
import useStore from "@/store/useStore";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import AppButton from "../ui/AppButton";
import EmptyView from "../ui/EmptyView";

const TodayTab = ({ scrollY, onOpenQuestModal, onOpenCatalog }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation(["tasks"]);
  const { completeTask } = useTaskActions();
  const activeTaskIds = useStore((state) => state.activeTaskIds);
  const trackedTasks = useStore((state) => state.trackedTasks);
  // Ziehen zum Aktualisieren lädt den Fortschritt aus GET /me neu (LP im Toolbar)
  const { refetch: refetchProfile, isRefetching } = useMyProfile();

  // Getrackte Tasks aus dem Store (Snapshot). Nur Backend-Tasks: alte Einträge aus dem früheren
  // lokalen Mock-Katalog (Zahlen-IDs) erreichen nie das Backend und werden ausgeblendet.
  const myActiveTasks = useMemo(
    () =>
      activeTaskIds
        .filter(isServerId)
        .map((id) => trackedTasks?.[String(id)])
        .filter(Boolean),
    [activeTaskIds, trackedTasks]
  );

  const listData = useMemo(() => [{ id: "active_tasks", type: "active_tasks" }], []);

  const getIconConfig = useCallback(
    (icon) =>
      icon && typeof icon === "object"
        ? icon
        : { name: icon || "checkmark", color: MyTheme.accent, bg: addOpacity(MyTheme.accent, 0.16) },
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
          completionRef: completed.completionRef,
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
                    iconColor={MyTheme.accent}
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
      onRefresh={refetchProfile}
      refreshing={isRefetching}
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
