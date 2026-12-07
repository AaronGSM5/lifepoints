import React, { Fragment, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LayoutAnimation, Platform, ScrollView, StyleSheet, UIManager, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppPressable from "@/components/ui/AppPressable";
import AppText from "@/components/ui/AppText";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import BaseCard from "../ui/BaseCard";
import Separator from "../ui/Separator";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// tasks: [{ id, title, icon }] – z. B. aus den heutigen Activities
export default function TaskSelector({ tasks = [], selectedTaskId, onSelectTask }) {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const [expanded, setExpanded] = useState(false);
  const reduceMotion = useReducedMotion();

  const availableTasks = tasks;

  const selectedTask = useMemo(
    () => availableTasks.find((entry) => String(entry.id) === String(selectedTaskId)),
    [availableTasks, selectedTaskId]
  );

  const toggleExpand = useCallback(() => {
    if (!reduceMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((prev) => !prev);
  }, [reduceMotion]);

  const handleSelect = useCallback(
    (taskId) => {
      onSelectTask(taskId);
      if (!reduceMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      setExpanded(false);
    },
    [onSelectTask, reduceMotion]
  );

  return (
    <BaseCard padding={0}>
      <AppPressable
        style={styles.header}
        onPress={toggleExpand}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View style={styles.headerLeft}>
          <View style={[styles.iconBox, selectedTask && { backgroundColor: MyTheme.accent }]}>
            <Icon
              name={selectedTask?.icon || "target"}
              size={20}
              color={selectedTask ? MyTheme.textOnAccent : MyTheme.textMuted}
            />
          </View>
          <View>
            <AppText type="caption">{t("Related task")}</AppText>
            <AppText bold style={{ marginTop: 2 }}>
              {selectedTask ? t(selectedTask.title) : t("Select task")}
            </AppText>
          </View>
        </View>

        <Icon name={expanded ? "up" : "down"} />
      </AppPressable>
      {expanded && (
        <>
          <Separator />
          <ScrollView style={styles.scrollArea} nestedScrollEnabled={true}>
            {availableTasks.map((task) => {
              const isSelected = String(task.id) === String(selectedTaskId);
              return (
                <Fragment key={String(task.id)}>
                  <AppPressable
                    style={styles.taskItem}
                    onPress={() => handleSelect(task.id)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                  >
                    <View style={styles.taskItemLeft}>
                      <Icon
                        name={task.icon || "checkmark"}
                        size={20}
                        color={isSelected ? MyTheme.accent : MyTheme.text}
                      />
                      <AppText bold style={isSelected && { color: MyTheme.accent }}>
                        {t(task.title)}
                      </AppText>
                    </View>
                    {isSelected && <Icon name="checkmark" size={20} color={MyTheme.accent} />}
                  </AppPressable>
                  <Separator />
                </Fragment>
              );
            })}
          </ScrollView>
        </>
      )}
    </BaseCard>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      padding: Spacing.md
    },
    headerLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: Radius.sm,
      backgroundColor: theme.border,
      justifyContent: "center",
      alignItems: "center"
    },
    scrollArea: {
      maxHeight: 200
    },
    taskItem: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.md
    },
    taskItemLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    }
  });
