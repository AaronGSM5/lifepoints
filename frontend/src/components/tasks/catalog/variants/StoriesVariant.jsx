import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

const STORY_DURATION = 6000;

// 15 · Stories: jede Kategorie ist eine Story. Die Tasks laufen nacheinander ab (Fortschrittsbalken oben);
// links tippen = zurück, rechts tippen = weiter. Gesehene Kategorien verlieren ihren farbigen Ring.
const StoriesVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const reduceMotion = useReducedMotion();
  const { groups, track, instaTrack, isTracked, openTask } = catalog;
  const [position, setPosition] = useState({ group: 0, task: 0 });
  const [seen, setSeen] = useState(() => new Set());
  const [progress] = useState(() => new Animated.Value(0));

  const group = groups[position.group] ?? groups[0];
  const task = group?.tasks[position.task];
  const tone = categoryTone(group?.category);

  const go = useCallback(
    (step) => {
      setPosition((prev) => {
        const current = groups[prev.group];
        const nextTask = prev.task + step;
        if (nextTask >= 0 && nextTask < current.tasks.length) return { ...prev, task: nextTask };
        if (step > 0) {
          setSeen((s) => new Set(s).add(current.category));
          return { group: (prev.group + 1) % groups.length, task: 0 };
        }
        const prevGroup = Math.max(prev.group - 1, 0);
        return { group: prevGroup, task: prev.group === 0 ? 0 : groups[prevGroup].tasks.length - 1 };
      });
    },
    [groups]
  );

  // Automatisch weiter nach STORY_DURATION (nicht bei reduzierter Bewegung)
  useEffect(() => {
    progress.setValue(0);
    if (reduceMotion) return undefined;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: STORY_DURATION,
      easing: Easing.linear,
      useNativeDriver: false
    });
    animation.start(({ finished }) => finished && go(1));
    return () => animation.stop();
  }, [position, progress, go, reduceMotion]);

  if (!group || !task) return null;

  const rings = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rings}>
      {groups.map((g, index) => {
        const ringTone = categoryTone(g.category);
        const active = index === position.group;
        const wasSeen = seen.has(g.category) && !active;
        return (
          <Pressable
            key={g.category}
            onPress={() => setPosition({ group: index, task: 0 })}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={styles.ringItem}
          >
            <View
              style={[
                styles.ring,
                { borderColor: wasSeen ? MyTheme.inputBorder : ringTone },
                active && styles.ringActive
              ]}
            >
              <TaskGlyph icon={g.icon} tone={ringTone} size={54} round />
            </View>
            <AppText type="caption" bold={active} numberOfLines={1}>
              {t(`categories.${g.category}`, g.category)}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  const story = (
    <View style={[styles.story, { backgroundColor: addOpacity(tone, 0.16), borderColor: addOpacity(tone, 0.4) }]}>
      <View style={styles.bars}>
        {group.tasks.map((item, index) => (
          <View key={item.id} style={styles.bar}>
            {index < position.task && <View style={[styles.barFill, styles.full]} />}
            {index === position.task && (
              <Animated.View
                style={[
                  styles.barFill,
                  {
                    width: reduceMotion
                      ? "100%"
                      : progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] })
                  }
                ]}
              />
            )}
          </View>
        ))}
      </View>
      <View style={styles.storyHead}>
        <TaskGlyph icon={group.icon} tone={tone} size={28} round />
        <AppText bold>{t(`categories.${group.category}`, group.category)}</AppText>
        <AppText type="caption">
          {position.task + 1}/{group.tasks.length}
        </AppText>
      </View>

      <View style={styles.storyBody}>
        <TaskGlyph icon={task.icon} tone={tone} size={112} round filled />
        <AppText type="h1" style={styles.center}>
          {t(task.title)}
        </AppText>
        <AppText style={[styles.center, styles.muted]}>{t(task.description)}</AppText>
        <LpPoints points={task.lifepoints} size="large" />
      </View>

      <Pressable
        style={[styles.tapZone, styles.tapLeft]}
        onPress={() => go(-1)}
        accessibilityRole="button"
        accessibilityLabel={t("catalogVariants.previous")}
      />
      <Pressable
        style={[styles.tapZone, styles.tapRight]}
        onPress={() => go(1)}
        accessibilityRole="button"
        accessibilityLabel={t("catalogVariants.next")}
      />

      <View style={styles.storyActions}>
        <AppButton variant="ghost" size="sm" title={t("catalogVariants.details")} onPress={() => openTask(task)} />
        <View style={styles.flex} />
        <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={44} />
        <AppButton title={t("catalogVariants.doneNow")} onPress={() => instaTrack(task)} />
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "stories" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => (
        <View style={styles.wrapper}>
          {rings}
          <View style={styles.padded}>{story}</View>
        </View>
      )}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      gap: Spacing.md
    },
    padded: {
      paddingHorizontal: Spacing.md
    },
    rings: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md
    },
    ringItem: {
      alignItems: "center",
      gap: Spacing.xs,
      width: 72
    },
    ring: {
      padding: 3,
      borderRadius: 40,
      borderWidth: 2
    },
    ringActive: {
      transform: [{ scale: 1.06 }]
    },
    story: {
      minHeight: 520,
      borderRadius: Spacing.borderRadius.lg + 4,
      borderWidth: 1,
      padding: Spacing.md,
      gap: Spacing.md,
      overflow: "hidden"
    },
    bars: {
      flexDirection: "row",
      gap: Spacing.xs
    },
    bar: {
      flex: 1,
      height: 3,
      borderRadius: 2,
      overflow: "hidden",
      backgroundColor: addOpacity(theme.text, 0.2)
    },
    barFill: {
      height: "100%",
      backgroundColor: theme.text
    },
    full: {
      width: "100%"
    },
    storyHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    storyBody: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.md,
      paddingHorizontal: Spacing.md
    },
    tapZone: {
      position: "absolute",
      top: 60,
      bottom: 80,
      width: "35%"
    },
    tapLeft: {
      left: 0
    },
    tapRight: {
      right: 0
    },
    storyActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    center: {
      textAlign: "center"
    },
    muted: {
      color: theme.muted
    },
    flex: {
      flex: 1
    }
  });

export default StoriesVariant;
