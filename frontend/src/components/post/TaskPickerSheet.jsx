import React, { memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import AppText from "@/components/ui/AppText";
import BaseBottomSheet from "@/components/ui/BaseBottomSheet";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { filterTasksByQuery } from "@/utils/postHelpers";

import PostActionBar from "./PostActionBar";

const formatTime = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

const TaskRow = memo(({ task, isSelected, onPress, styles, theme }) => (
  <Pressable
    onPress={onPress}
    disabled={task.disabled}
    accessibilityRole="button"
    accessibilityLabel={task.title}
    accessibilityState={{ selected: isSelected, disabled: task.disabled }}
    style={({ pressed }) => [
      styles.row,
      isSelected && styles.rowSelected,
      task.disabled && styles.rowDisabled,
      pressed && !task.disabled && styles.rowPressed
    ]}
  >
    <Icon name={task.icon || "tasks"} size={22} color={task.disabled ? theme.muted : theme.primaryAccent} />
    <View style={styles.rowText}>
      <AppText bold numberOfLines={1} style={task.disabled && { color: theme.muted }}>
        {task.title}
      </AppText>
      {task.completedAt ? (
        <AppText type="caption" style={styles.rowMeta}>
          {formatTime(task.completedAt)}
        </AppText>
      ) : null}
    </View>
    {typeof task.points === "number" && !task.disabled ? (
      <AppText bold style={styles.points}>{`+${task.points} LP`}</AppText>
    ) : null}
    {isSelected ? <Icon name="checkmark" size={20} color={theme.primaryAccent} /> : null}
  </Pressable>
));
TaskRow.displayName = "TaskRow";

// Task-Menü (Bottom-Sheet, ca. 75 % Höhe). Kopf: dieselbe Leiste wie auf Screen 1 (Task-Auswahl + „→“).
// recent: in den letzten 24 h erledigte, wählbare Tasks · all: übriger Katalog, ausgegraut
const TaskPickerSheet = memo(
  ({
    isVisible,
    onClose,
    recent = [],
    all = [],
    selectedTaskId,
    onSelectTask,
    canContinue,
    onContinue,
    onBrowseCatalog
  }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
    const { t } = useTranslation("post");
    const [query, setQuery] = useState("");

    const visibleRecent = useMemo(() => filterTasksByQuery(recent, query), [recent, query]);
    const visibleAll = useMemo(() => filterTasksByQuery(all, query), [all, query]);
    const selectedTask = useMemo(
      () => recent.find((task) => String(task.id) === String(selectedTaskId)) ?? null,
      [recent, selectedTaskId]
    );
    const isSearching = query.trim().length > 0;
    const hasNoMatch = isSearching && visibleRecent.length === 0 && visibleAll.length === 0;

    return (
      <BaseBottomSheet isVisible={isVisible} onClose={onClose} containerStyle={styles.sheet}>
        <View testID="task-picker-header" style={styles.header}>
          <PostActionBar
            taskTitle={selectedTask?.title}
            taskIcon={selectedTask?.icon}
            canContinue={canContinue}
            onPressTask={onClose}
            onContinue={onContinue}
            isOpen
          />
        </View>

        <View style={styles.search}>
          <AppInput
            icon="search"
            placeholder={t("Search tasks")}
            value={query}
            onChangeText={setQuery}
            bottomMargin={false}
            autoCorrect={false}
          />
        </View>

        <ScrollView
          testID="task-picker-list"
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {hasNoMatch ? (
            <AppText style={styles.hint}>{t("No matching tasks")}</AppText>
          ) : (
            <>
              <AppText bold style={styles.sectionTitle}>
                {t("Recently completed · 24 h")}
              </AppText>
              {recent.length === 0 ? (
                <View style={styles.empty}>
                  <AppText style={styles.hint}>{t("You haven't completed a task in the last 24 hours.")}</AppText>
                  <AppButton title={t("Go to catalog")} variant="outline" size="sm" onPress={onBrowseCatalog} />
                </View>
              ) : (
                visibleRecent.map((task) => (
                  <TaskRow
                    key={`recent-${task.id}`}
                    task={task}
                    isSelected={String(task.id) === String(selectedTaskId)}
                    onPress={() => onSelectTask(task.id)}
                    styles={styles}
                    theme={MyTheme}
                  />
                ))
              )}

              {visibleAll.length > 0 && (
                <>
                  <AppText bold style={styles.sectionTitle}>
                    {t("All tasks")}
                  </AppText>
                  {visibleAll.map((task) => (
                    <TaskRow
                      key={`all-${task.id}`}
                      task={task}
                      isSelected={false}
                      onPress={() => onSelectTask(task.id)}
                      styles={styles}
                      theme={MyTheme}
                    />
                  ))}
                </>
              )}
            </>
          )}
        </ScrollView>
      </BaseBottomSheet>
    );
  }
);
TaskPickerSheet.displayName = "TaskPickerSheet";

export default TaskPickerSheet;

const getStyles = (theme) =>
  StyleSheet.create({
    sheet: {
      height: "75%",
      maxHeight: "95%"
    },
    header: {
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.sm
    },
    search: {
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.sm
    },
    content: {
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.xl,
      gap: Spacing.xs
    },
    sectionTitle: {
      color: theme.muted,
      fontSize: 12,
      marginTop: Spacing.md,
      marginBottom: Spacing.xs,
      textTransform: "uppercase"
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.sm,
      borderRadius: Spacing.borderRadius.md
    },
    rowSelected: {
      backgroundColor: theme.glas,
      borderWidth: 1,
      borderColor: theme.primaryAccent
    },
    rowDisabled: {
      opacity: 0.5
    },
    rowPressed: {
      backgroundColor: theme.glas
    },
    rowText: {
      flex: 1
    },
    rowMeta: {
      color: theme.muted
    },
    points: {
      color: theme.primaryAccent
    },
    empty: {
      gap: Spacing.sm,
      alignItems: "flex-start",
      paddingVertical: Spacing.sm
    },
    hint: {
      color: theme.muted
    }
  });
