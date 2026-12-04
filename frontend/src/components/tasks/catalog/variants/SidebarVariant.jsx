import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

const RAIL_WIDTH = 84;

// 19 · Seitenleiste: links eine schmale Leiste mit den Kategorien (wie ein Shop-Menü),
// rechts die Tasks der gewählten Kategorie mit Beschreibung. Ein Daumen-Griff, kein langes Scrollen.
const SidebarVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { groups, openTask, track, isTracked } = catalog;
  const [selected, setSelected] = useState(null);
  const active = groups.find((group) => group.category === selected) ?? groups[0];
  if (!active) return null;
  const activeTone = categoryTone(active.category);

  const layout = (
    <View style={styles.layout}>
      <View style={styles.rail}>
        {groups.map((group) => {
          const tone = categoryTone(group.category);
          const isActive = group.category === active.category;
          return (
            <Pressable
              key={group.category}
              onPress={() => setSelected(group.category)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={[styles.railItem, isActive && { backgroundColor: addOpacity(tone, 0.14) }]}
            >
              {isActive && <View style={[styles.indicator, { backgroundColor: tone }]} />}
              <TaskGlyph icon={group.icon} tone={tone} size={36} round filled={isActive} />
              <AppText type="caption" bold={isActive} numberOfLines={1} style={styles.railText}>
                {t(`categories.${group.category}`, group.category)}
              </AppText>
              <AppText type="caption" style={styles.railCount}>
                {group.count}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.panel}>
        <View>
          <AppText type="h2">{t(`categories.${active.category}`, active.category)}</AppText>
          <AppText type="caption">
            {t("catalogVariants.tasksCount", { count: active.count })} · {active.totalLp} LP
          </AppText>
        </View>
        {active.tasks.map((task) => (
          <Pressable
            key={task.id}
            onPress={() => openTask(task)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.item, { borderLeftColor: activeTone }, pressed && styles.pressed]}
          >
            <View style={styles.itemHead}>
              <AppText bold numberOfLines={2} style={styles.flex}>
                {t(task.title)}
              </AppText>
              <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={30} />
            </View>
            <AppText type="caption" numberOfLines={3}>
              {t(task.description)}
            </AppText>
            <LpPoints points={task.lifepoints} size="xs" />
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "sidebar" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => layout}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    layout: {
      flexDirection: "row",
      gap: Spacing.md,
      paddingRight: Spacing.md
    },
    rail: {
      width: RAIL_WIDTH,
      paddingVertical: Spacing.sm,
      gap: Spacing.xs,
      borderTopRightRadius: Spacing.borderRadius.lg,
      borderBottomRightRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      alignSelf: "flex-start"
    },
    railItem: {
      alignItems: "center",
      gap: 2,
      paddingVertical: Spacing.sm,
      marginHorizontal: Spacing.xs,
      borderRadius: Spacing.borderRadius.md
    },
    indicator: {
      position: "absolute",
      left: -Spacing.xs,
      top: Spacing.md,
      bottom: Spacing.md,
      width: 3,
      borderRadius: 2
    },
    railText: {
      color: theme.text,
      fontSize: 11,
      lineHeight: 14
    },
    railCount: {
      fontSize: 11,
      lineHeight: 14
    },
    panel: {
      flex: 1,
      gap: Spacing.md
    },
    item: {
      gap: Spacing.xs,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: addOpacity(theme.primary, 0.6),
      borderLeftWidth: 3
    },
    itemHead: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: Spacing.sm
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.8
    }
  });

export default SidebarVariant;
