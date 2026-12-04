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

import { categoryTone, MOODS, primaryCategory, tasksForMood } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 22 · Stimmung: Erst sagen, wie man sich fühlt, dann passende Tasks sehen. Jede Stimmung hat einen Farbton
// (den ihrer Kategorie); die Auswahl färbt den ganzen Bereich darunter.
const MoodVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked } = catalog;
  const [moodKey, setMoodKey] = useState(MOODS[0].key);
  const mood = MOODS.find((entry) => entry.key === moodKey) ?? MOODS[0];
  const tone = categoryTone(mood.categories[0]);
  const result = useMemo(() => tasksForMood(tasks, moodKey), [tasks, moodKey]);

  const picker = (
    <View style={styles.pickerBlock}>
      <AppText type="h2" style={styles.question}>
        {t("catalogVariants.moodQuestion")}
      </AppText>
      <View style={styles.moods}>
        {MOODS.map((entry) => {
          const active = entry.key === moodKey;
          const entryTone = categoryTone(entry.categories[0]);
          return (
            <Pressable
              key={entry.key}
              onPress={() => {
                triggerHaptic();
                setMoodKey(entry.key);
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.mood,
                active && { backgroundColor: addOpacity(entryTone, 0.2), borderColor: entryTone },
                pressed && styles.pressed
              ]}
            >
              <View style={[styles.moodIcon, { backgroundColor: addOpacity(entryTone, active ? 0.9 : 0.15) }]}>
                <Icon name={entry.icon} size={22} color={active ? MyTheme.background : entryTone} outline={!active} />
              </View>
              <AppText type="caption" bold numberOfLines={1} style={active && { color: MyTheme.text }}>
                {t(`catalogVariants.moods.${entry.key}`)}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.banner, { backgroundColor: addOpacity(tone, 0.1), borderColor: addOpacity(tone, 0.35) }]}>
        <AppText style={styles.flex}>
          {result.fallback ? t("catalogVariants.moodFallback") : t(`catalogVariants.moodLines.${mood.key}`)}
        </AppText>
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={result.tasks}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <>
          {header}
          {picker}
        </>
      }
      contentContainerStyle={styles.content}
      renderItem={({ item: task, index }) => {
        const taskTone = categoryTone(primaryCategory(task));
        return (
          <Pressable
            onPress={() => openTask(task)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.card, index === 0 && { borderColor: tone }, pressed && styles.pressed]}
          >
            <TaskGlyph icon={task.icon} tone={taskTone} size={48} round />
            <View style={styles.flex}>
              <AppText bold numberOfLines={1}>
                {t(task.title)}
              </AppText>
              <AppText type="caption" numberOfLines={2}>
                {t(task.description)}
              </AppText>
            </View>
            <View style={styles.side}>
              <LpPoints points={task.lifepoints} size="xs" />
              <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={32} />
            </View>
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
    pickerBlock: {
      gap: Spacing.md,
      marginBottom: Spacing.sm
    },
    question: {
      textAlign: "center"
    },
    moods: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: Spacing.xs
    },
    mood: {
      flex: 1,
      alignItems: "center",
      gap: Spacing.xs,
      paddingVertical: Spacing.sm,
      borderRadius: Spacing.borderRadius.md,
      borderWidth: 1,
      borderColor: "transparent"
    },
    moodIcon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center"
    },
    banner: {
      flexDirection: "row",
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      borderWidth: 1
    },
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    side: {
      alignItems: "flex-end",
      gap: Spacing.sm
    },
    flex: {
      flex: 1,
      gap: 2
    },
    pressed: {
      opacity: 0.75
    }
  });

export default MoodVariant;
