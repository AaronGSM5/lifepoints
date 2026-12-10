import React, { memo, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppBadge from "@/components/ui/AppBadge";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import AppPressable from "@/components/ui/AppPressable";
import AppText from "@/components/ui/AppText";
import BaseBottomSheet from "@/components/ui/BaseBottomSheet";
import { Press } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { filterTasksByQuery } from "@/utils/postHelpers";

import PostActionBar from "./PostActionBar";

const formatTime = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

const TaskRow = memo(({ task, isSelected, onPress, styles, theme }) => (
  <AppPressable
    feedback="highlight"
    onPress={onPress}
    disabled={task.disabled}
    accessibilityRole="button"
    accessibilityLabel={task.title}
    accessibilityState={{ selected: isSelected, disabled: task.disabled }}
    style={[styles.row, isSelected && styles.rowSelected, task.disabled && styles.rowDisabled]}
  >
    <Icon name={task.icon || "tasks"} size={22} color={task.disabled ? theme.textMuted : theme.accent} />
    <View style={styles.rowText}>
      <AppText bold numberOfLines={1} style={task.disabled && { color: theme.textMuted }}>
        {task.title}
      </AppText>
      {task.completedAt ? (
        <AppText type="caption" style={styles.rowMeta}>
          {formatTime(task.completedAt)}
        </AppText>
      ) : null}
    </View>
    {typeof task.points === "number" ? (
      // Erledigt: verdiente LP (glass, mint); noch nicht erledigt: mögliche LP (outline, grau)
      <AppBadge
        label={task.disabled ? `${task.points} LP` : `+${task.points} LP`}
        variant={task.disabled ? "outline" : "glass"}
        style={styles.points}
      />
    ) : null}
    {isSelected ? <Icon name="checkmark" size={20} color={theme.accent} /> : null}
  </AppPressable>
));
TaskRow.displayName = "TaskRow";

// Task-Menü (Bottom-Sheet, 80 % Höhe wie alle Sheets). Kopf: dieselbe Leiste wie auf Screen 1 (Task-Auswahl + „→“).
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
    // Beim Suchen ohne Treffer unter den erledigten Tasks keine leere Überschrift stehen lassen
    const showRecentSection = recent.length === 0 || !isSearching || visibleRecent.length > 0;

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
              {showRecentSection && (
                <AppText type="caption" bold style={styles.sectionTitle}>
                  {t("Recently completed · 24 h")}
                </AppText>
              )}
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
                  <AppText type="caption" bold style={styles.sectionTitle}>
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
      height: "80%"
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
      color: theme.textMuted,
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
      borderRadius: Radius.lg
    },
    rowSelected: {
      backgroundColor: addOpacity(theme.accent, 0.1),
      borderWidth: 1,
      borderColor: theme.accent
    },
    rowDisabled: {
      opacity: Press.disabledOpacity
    },
    rowText: {
      flex: 1
    },
    rowMeta: {
      color: theme.textMuted
    },
    points: {
      alignSelf: "center"
    },
    empty: {
      gap: Spacing.sm,
      alignItems: "flex-start",
      paddingVertical: Spacing.sm
    },
    hint: {
      color: theme.textMuted
    }
  });
