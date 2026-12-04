import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import { buildWeekPlan, categoryTone, primaryCategory, sumLp, sumMinutes } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 32 · Wochenplan: Jeder Wochentag hat drei feste Tasks, die Woche ist stabil gemischt. Oben die Tageleiste
// mit farbigen Punkten je Kategorie, darunter der gewählte Tag als Stundenplan.
const WeekVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked, completionCount } = catalog;
  const week = useMemo(() => buildWeekPlan(tasks, new Date(), 3), [tasks]);
  const todayIndex = Math.max(0, week.findIndex((day) => day.isToday));
  const [selected, setSelected] = useState(todayIndex);
  const day = week[selected] ?? week[0];

  const strip = (
    <View style={styles.stripBlock}>
      <View style={styles.strip}>
        {week.map((entry, index) => {
          const active = index === selected;
          return (
            <Pressable
              key={entry.weekday}
              onPress={() => {
                triggerHaptic();
                setSelected(index);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.day,
                active && styles.dayActive,
                entry.isToday && !active && styles.dayToday,
                entry.isPast && !active && styles.dayPast
              ]}
            >
              <AppText type="caption" bold style={active && styles.dayTextActive}>
                {t(`catalogVariants.weekdays.${entry.weekday}`)}
              </AppText>
              <AppText type="title" style={active && styles.dayTextActive}>
                {entry.date.getDate()}
              </AppText>
              <View style={styles.dots}>
                {entry.tasks.map((task, k) => (
                  <View
                    key={`${task.id}_${k}`}
                    style={[styles.dotSmall, { backgroundColor: categoryTone(primaryCategory(task)) }]}
                  />
                ))}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.dayHead}>
        <AppText type="h2" style={styles.flex}>
          {day.isToday ? t("catalogVariants.weekToday") : t(`catalogVariants.weekdaysLong.${day.weekday}`)}
        </AppText>
        <AppText type="caption">
          {t("catalogVariants.minutes", { count: sumMinutes(day.tasks) })} · {sumLp(day.tasks)} LP
        </AppText>
      </View>
    </View>
  );

  const slots = ["morning", "noon", "evening"];

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={day.tasks.map((task, index) => ({ id: `${day.weekday}_${index}_${task.id}`, task, index }))}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <>
          {header}
          {strip}
        </>
      }
      contentContainerStyle={styles.content}
      renderItem={({ item: { task, index } }) => {
        const tone = categoryTone(primaryCategory(task));
        const done = completionCount(task) > 0;
        const isLast = index === day.tasks.length - 1;
        return (
          <View style={styles.slotRow}>
            <View style={styles.timeline}>
              <AppText type="caption" bold style={styles.slotLabel}>
                {t(`catalogVariants.weekSlots.${slots[index % slots.length]}`)}
              </AppText>
              <View style={[styles.node, { borderColor: tone }, done && { backgroundColor: tone }]}>
                {done && <Icon name="checkmark" size={12} color={MyTheme.background} outline={false} />}
              </View>
              {!isLast && <View style={styles.line} />}
            </View>
            <Pressable
              onPress={() => openTask(task)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.card, { borderColor: addOpacity(tone, 0.35) }, pressed && styles.pressed]}
            >
              <TaskGlyph icon={task.icon} tone={tone} size={44} />
              <View style={styles.flex}>
                <AppText bold numberOfLines={1}>
                  {t(task.title)}
                </AppText>
                <AppText type="caption" numberOfLines={2}>
                  {t(task.description)}
                </AppText>
                <LpPoints points={task.lifepoints} size="xs" />
              </View>
              {!day.isPast && <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={32} />}
            </Pressable>
          </View>
        );
      }}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md
    },
    stripBlock: {
      gap: Spacing.lg,
      marginBottom: Spacing.md
    },
    strip: {
      flexDirection: "row",
      gap: 6
    },
    day: {
      flex: 1,
      alignItems: "center",
      gap: 2,
      paddingVertical: Spacing.sm,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: theme.glas,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    dayActive: {
      backgroundColor: theme.primaryAccent,
      borderColor: theme.primaryAccent
    },
    dayToday: {
      borderColor: theme.primaryAccent
    },
    dayPast: {
      opacity: 0.55
    },
    dayTextActive: {
      color: theme.background
    },
    dots: {
      flexDirection: "row",
      gap: 2,
      marginTop: 2
    },
    dotSmall: {
      width: 5,
      height: 5,
      borderRadius: 3
    },
    dayHead: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: Spacing.sm
    },
    slotRow: {
      flexDirection: "row",
      gap: Spacing.md
    },
    timeline: {
      width: 56,
      alignItems: "center"
    },
    slotLabel: {
      fontSize: 10,
      textTransform: "uppercase",
      letterSpacing: 1,
      marginBottom: Spacing.xs
    },
    node: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 2,
      alignItems: "center",
      justifyContent: "center"
    },
    line: {
      flex: 1,
      width: 2,
      backgroundColor: theme.separator,
      marginVertical: Spacing.xs
    },
    card: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.md,
      marginBottom: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1
    },
    flex: {
      flex: 1,
      gap: 4
    },
    pressed: {
      opacity: 0.75
    }
  });

export default WeekVariant;
