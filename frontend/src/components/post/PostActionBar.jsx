import React, { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

export const ACTION_BAR_HEIGHT = 64;

// Leiste von Screen 1 und Kopf des Task-Menüs: links die Task-Auswahl, rechts „→“ (64 × 64 pt)
const PostActionBar = memo(({ taskTitle, taskIcon, canContinue, onPressTask, onContinue, isOpen = false, style }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("post");
  const label = taskTitle || t("Select task");

  return (
    <View style={[styles.bar, style]}>
      <Pressable
        onPress={onPressTask}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: isOpen }}
        style={({ pressed }) => [styles.taskButton, pressed && styles.pressed]}
      >
        <Icon name={taskIcon || "tasks"} size={22} color={taskTitle ? MyTheme.primaryAccent : MyTheme.muted} />
        <View style={styles.taskText}>
          <AppText type="caption" style={styles.taskLabel}>
            {t("Task")}
          </AppText>
          <AppText bold numberOfLines={1}>
            {label}
          </AppText>
        </View>
        <Icon name={isOpen ? "down" : "up"} size={18} color={MyTheme.muted} />
      </Pressable>

      <AppButton
        icon={<Icon name="right" size={26} color={canContinue ? MyTheme.background : MyTheme.muted} />}
        accessibilityLabel={t("Continue")}
        onPress={onContinue}
        disabled={!canContinue}
        variant={canContinue ? "primary" : "secondary"}
        style={styles.arrow}
        borderStyle={styles.arrowInner}
      />
    </View>
  );
});
PostActionBar.displayName = "PostActionBar";

export default PostActionBar;

const getStyles = (theme) =>
  StyleSheet.create({
    bar: {
      height: ACTION_BAR_HEIGHT,
      flexDirection: "row",
      gap: Spacing.sm
    },
    taskButton: {
      flex: 1,
      height: ACTION_BAR_HEIGHT,
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: theme.primary,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    pressed: {
      opacity: 0.8
    },
    taskText: {
      flex: 1
    },
    taskLabel: {
      color: theme.muted,
      fontSize: 11
    },
    arrow: {
      width: ACTION_BAR_HEIGHT,
      height: ACTION_BAR_HEIGHT
    },
    arrowInner: {
      width: ACTION_BAR_HEIGHT,
      height: ACTION_BAR_HEIGHT,
      borderRadius: Spacing.borderRadius.lg,
      paddingHorizontal: 0,
      paddingVertical: 0
    }
  });
