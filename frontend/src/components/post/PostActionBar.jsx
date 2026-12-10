import React, { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppButton from "@/components/ui/AppButton";
import AppPressable from "@/components/ui/AppPressable";
import AppText from "@/components/ui/AppText";
import { Radius } from "@/constants/Radius";
import { Shadows } from "@/constants/Shadows";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

export const ACTION_BAR_HEIGHT = 64;

// Leiste von Screen 1 und Kopf des Task-Menüs: links die Task-Auswahl (Pille), rechts „→“ (64 × 64 pt)
// floating: Leiste schwebt über der Galerie und bekommt Schatten (im Sheet-Kopf nicht)
const PostActionBar = memo(
  ({ taskTitle, taskIcon, canContinue, onPressTask, onContinue, isOpen = false, floating = false, style }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
    const { t } = useTranslation("post");
    const label = taskTitle || t("Select task");

    return (
      <View style={[styles.bar, style]}>
        <AppPressable
          onPress={onPressTask}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{ expanded: isOpen }}
          style={[styles.taskButton, floating && styles.floating]}
        >
          <Icon name={taskIcon || "tasks"} size={22} color={taskTitle ? MyTheme.accent : MyTheme.textMuted} />
          <View style={styles.taskText}>
            <AppText type="caption" style={styles.taskLabel}>
              {t("Task")}
            </AppText>
            <AppText bold numberOfLines={1}>
              {label}
            </AppText>
          </View>
          <Icon name={isOpen ? "down" : "up"} size={18} color={MyTheme.textMuted} />
        </AppPressable>

        <AppButton
          icon={<Icon name="right" size={26} color={canContinue ? MyTheme.textOnAccent : MyTheme.textMuted} />}
          accessibilityLabel={t("Continue")}
          onPress={onContinue}
          disabled={!canContinue}
          variant={canContinue ? "primary" : "secondary"}
          size="xl"
          style={floating && styles.floating}
        />
      </View>
    );
  }
);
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
      borderRadius: Radius.full,
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.border
    },
    floating: {
      borderRadius: Radius.full,
      boxShadow: Shadows.floating
    },
    taskText: {
      flex: 1
    },
    taskLabel: {
      color: theme.textMuted
    }
  });
