import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone, pickTaskOfTheDay, primaryCategory } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 05 · Spotlight: „Task des Tages“ als Hero, darunter nach Art des Tasks sortiert
// (sofort erledigt vs. zum Mitzählen) und was man noch nie gemacht hat
const SpotlightVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, trackedIds, completedCounts, openTask, track, instaTrack, isTracked, completionCount } = catalog;

  const hero = useMemo(
    () => pickTaskOfTheDay(tasks, { trackedIds, completedCounts }),
    [tasks, trackedIds, completedCounts]
  );
  const others = useMemo(() => tasks.filter((task) => task.id !== hero?.id), [tasks, hero]);
  const quick = useMemo(() => others.filter((task) => !task.requiresInput), [others]);
  const counting = useMemo(() => others.filter((task) => task.requiresInput), [others]);
  const untried = useMemo(() => others.filter((task) => !completionCount(task)).slice(0, 6), [others, completionCount]);

  const sections = useMemo(
    () =>
      [
        hero && { id: "hero", type: "hero" },
        quick.length && { id: "quick", type: "rail", title: t("catalogVariants.quickWins"), icon: "fire", data: quick },
        counting.length && {
          id: "counting",
          type: "rows",
          title: t("catalogVariants.counting"),
          icon: "statsChart",
          data: counting
        },
        untried.length && {
          id: "untried",
          type: "rail",
          title: t("catalogVariants.untried"),
          icon: "bulb",
          data: untried
        }
      ].filter(Boolean),
    [hero, quick, counting, untried, t]
  );

  const renderHero = () => {
    const tone = categoryTone(primaryCategory(hero));
    return (
      <View style={[styles.hero, { borderColor: addOpacity(tone, 0.5) }]}>
        <View style={[styles.heroGlow, { backgroundColor: addOpacity(tone, 0.22) }]} />
        <View style={styles.heroBadge}>
          <Icon name="star" size={14} color={MyTheme.gold} outline={false} />
          <AppText type="caption" bold style={{ color: MyTheme.gold }}>
            {t("catalogVariants.taskOfTheDay")}
          </AppText>
        </View>
        <Pressable onPress={() => openTask(hero)} accessibilityRole="button" style={styles.heroBody}>
          <TaskGlyph icon={hero.icon} tone={tone} size={72} filled />
          <View style={styles.flex}>
            <AppText type="h2">{t(hero.title)}</AppText>
            <AppText style={styles.muted} numberOfLines={3}>
              {t(hero.description)}
            </AppText>
          </View>
        </Pressable>
        <View style={styles.heroFooter}>
          <LpPoints points={hero.lifepoints} size="medium" />
          <View style={styles.heroActions}>
            <TrackToggle tracked={isTracked(hero)} onPress={() => track(hero)} size={44} />
            <AppButton title={t("catalogVariants.doneNow")} onPress={() => instaTrack(hero)} />
          </View>
        </View>
      </View>
    );
  };

  const renderRail = (section) => (
    <View>
      <SectionHeader
        title={section.title}
        icon={section.icon}
        iconColor={MyTheme.primaryAccentText}
        style={styles.padded}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {section.data.map((task) => {
          const tone = categoryTone(primaryCategory(task));
          return (
            <Pressable
              key={task.id}
              onPress={() => openTask(task)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.mini, pressed && styles.pressed]}
            >
              <TaskGlyph icon={task.icon} tone={tone} size={36} />
              <AppText bold numberOfLines={2} style={styles.miniTitle}>
                {t(task.title)}
              </AppText>
              <LpPoints points={task.lifepoints} size="xs" />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderRows = (section) => (
    <View style={styles.padded}>
      <SectionHeader title={section.title} icon={section.icon} iconColor={MyTheme.primaryAccentText} />
      <View style={styles.rows}>
        {section.data.map((task) => {
          const tone = categoryTone(primaryCategory(task));
          return (
            <Pressable
              key={task.id}
              onPress={() => openTask(task)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.countRow, pressed && styles.pressed]}
            >
              <TaskGlyph icon={task.icon} tone={tone} size={40} round />
              <View style={styles.flex}>
                <AppText bold numberOfLines={1}>
                  {t(task.title)}
                </AppText>
                <AppText type="caption">{t("catalogVariants.counts", { unit: t(task.inputUnit) })}</AppText>
              </View>
              <LpPoints points={task.lifepoints} size="xs" />
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={sections}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={styles.gap} />}
      renderItem={({ item }) => {
        if (item.type === "hero") return <View style={styles.padded}>{renderHero()}</View>;
        if (item.type === "rows") return renderRows(item);
        return renderRail(item);
      }}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    padded: {
      paddingHorizontal: Spacing.md
    },
    gap: {
      height: Spacing.lg
    },
    hero: {
      borderRadius: Spacing.borderRadius.lg + 4,
      borderWidth: 1,
      padding: Spacing.lg,
      gap: Spacing.md,
      backgroundColor: theme.primary,
      overflow: "hidden"
    },
    heroGlow: {
      position: "absolute",
      right: -80,
      top: -80,
      width: 240,
      height: 240,
      borderRadius: 120
    },
    heroBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs,
      alignSelf: "flex-start",
      paddingVertical: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      borderRadius: Spacing.borderRadius.full,
      backgroundColor: addOpacity(theme.gold, 0.12)
    },
    heroBody: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md
    },
    heroFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between"
    },
    heroActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    muted: {
      color: theme.muted
    },
    rail: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.sm
    },
    mini: {
      width: 140,
      padding: Spacing.md,
      gap: Spacing.sm,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    miniTitle: {
      minHeight: 44
    },
    rows: {
      gap: Spacing.sm
    },
    countRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: addOpacity(theme.primary, 0.6),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.8
    }
  });

export default SpotlightVariant;
