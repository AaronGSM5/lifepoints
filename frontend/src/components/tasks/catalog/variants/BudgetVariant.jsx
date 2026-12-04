import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import { categoryTone, fitTimeBudget, primaryCategory, taskMinutes } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

const BUDGETS = [5, 10, 15, 30, 60];

// 23 · Zeitbudget: „Ich habe 15 Minuten“. Der Katalog packt die Zeit mit den Tasks voll, die pro Minute
// die meisten LP bringen; ein Balken zeigt, wie viel vom Budget verplant ist.
const BudgetVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked } = catalog;
  const [budget, setBudget] = useState(15);
  const plan = useMemo(() => fitTimeBudget(tasks, budget), [tasks, budget]);
  const untracked = plan.tasks.filter((task) => !isTracked(task));

  const top = (
    <View style={styles.top}>
      <View style={styles.clock}>
        <Icon name="timer" size={28} color={MyTheme.primaryAccentText} />
        <AppText type="h1">{budget}</AppText>
        <AppText type="caption">{t("catalogVariants.budgetUnit")}</AppText>
      </View>
      <View style={styles.options}>
        {BUDGETS.map((value) => {
          const active = value === budget;
          return (
            <Pressable
              key={value}
              onPress={() => {
                triggerHaptic();
                setBudget(value);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t("catalogVariants.minutes", { count: value })}
              style={[styles.option, active && styles.optionActive]}
            >
              <AppText bold style={active && styles.optionTextActive}>
                {value}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.bar}>
        {plan.tasks.map((task) => (
          <View
            key={task.id}
            style={[
              styles.segment,
              { flex: taskMinutes(task), backgroundColor: categoryTone(primaryCategory(task)) }
            ]}
          />
        ))}
        {budget - plan.minutes > 0 && <View style={{ flex: budget - plan.minutes }} />}
      </View>
      <AppText type="caption" style={styles.center}>
        {plan.tasks.length
          ? t("catalogVariants.budgetSummary", { minutes: plan.minutes, budget, lp: plan.lp })
          : t("catalogVariants.budgetEmpty")}
      </AppText>
    </View>
  );

  const footer = untracked.length ? (
    <AppButton
      title={t("catalogVariants.budgetTrackAll", { count: untracked.length })}
      onPress={() => untracked.forEach((task) => track(task))}
      fullWidth
      style={styles.footer}
    />
  ) : null;

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={plan.tasks}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <>
          {header}
          {top}
        </>
      }
      ListFooterComponent={footer}
      contentContainerStyle={styles.content}
      renderItem={({ item: task }) => {
        const tone = categoryTone(primaryCategory(task));
        return (
          <Pressable
            onPress={() => openTask(task)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={[styles.stripe, { backgroundColor: tone }]} />
            <TaskGlyph icon={task.icon} tone={tone} size={40} />
            <View style={styles.flex}>
              <AppText bold numberOfLines={1}>
                {t(task.title)}
              </AppText>
              <AppText type="caption">
                {t("catalogVariants.minutes", { count: taskMinutes(task) })} · {task.lifepoints} LP
              </AppText>
            </View>
            <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={32} />
          </Pressable>
        );
      }}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.sm
    },
    top: {
      gap: Spacing.md,
      marginBottom: Spacing.sm
    },
    clock: {
      alignSelf: "center",
      alignItems: "center",
      justifyContent: "center",
      width: 140,
      height: 140,
      borderRadius: 70,
      borderWidth: 6,
      borderColor: addOpacity(theme.primaryAccent, 0.5),
      backgroundColor: addOpacity(theme.primaryAccent, 0.06)
    },
    options: {
      flexDirection: "row",
      gap: Spacing.sm
    },
    option: {
      flex: 1,
      alignItems: "center",
      paddingVertical: Spacing.sm,
      borderRadius: Spacing.borderRadius.full,
      backgroundColor: theme.glas,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    optionActive: {
      backgroundColor: theme.primaryAccent,
      borderColor: theme.primaryAccent
    },
    optionTextActive: {
      color: theme.background
    },
    bar: {
      flexDirection: "row",
      height: 12,
      gap: 2,
      borderRadius: 6,
      overflow: "hidden",
      backgroundColor: theme.glas
    },
    segment: {
      height: "100%"
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.sm,
      paddingLeft: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1,
      borderColor: theme.inputBorder,
      overflow: "hidden"
    },
    stripe: {
      position: "absolute",
      left: 0,
      top: 0,
      bottom: 0,
      width: 4
    },
    footer: {
      marginTop: Spacing.md
    },
    center: {
      textAlign: "center"
    },
    flex: {
      flex: 1,
      gap: 2
    },
    pressed: {
      opacity: 0.75
    }
  });

export default BudgetVariant;
