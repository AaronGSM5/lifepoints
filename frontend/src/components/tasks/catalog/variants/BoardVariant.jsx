import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

const COLUMN_WIDTH = 248;

// 14 · Board: Kategorien als Spalten nebeneinander wie auf einer Pinnwand; quer wischen, um zu wechseln.
// Jede Karte hat ein farbiges Klebeband in der Kategorie-Farbe.
const BoardVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { groups, openTask, track, isTracked } = catalog;

  const board = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={COLUMN_WIDTH + Spacing.md}
      decelerationRate="fast"
      contentContainerStyle={styles.board}
    >
      {groups.map((group) => {
        const tone = categoryTone(group.category);
        return (
          <View key={group.category} style={styles.column}>
            <View style={styles.columnHead}>
              <View style={[styles.dot, { backgroundColor: tone }]} />
              <AppText type="title" style={styles.flex}>
                {t(`categories.${group.category}`, group.category)}
              </AppText>
              <View style={[styles.count, { backgroundColor: addOpacity(tone, 0.18) }]}>
                <AppText type="caption" bold style={{ color: tone }}>
                  {group.count}
                </AppText>
              </View>
            </View>
            {group.tasks.map((task, index) => (
              <Pressable
                key={task.id}
                onPress={() => openTask(task)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.card,
                  { transform: [{ rotate: index % 2 ? "0.6deg" : "-0.6deg" }] },
                  pressed && styles.pressed
                ]}
              >
                <View style={[styles.tape, { backgroundColor: addOpacity(tone, 0.55) }]} />
                <View style={styles.cardRow}>
                  <TaskGlyph icon={task.icon} tone={tone} size={32} />
                  <AppText bold numberOfLines={2} style={styles.flex}>
                    {t(task.title)}
                  </AppText>
                </View>
                <AppText type="caption" numberOfLines={2}>
                  {t(task.description)}
                </AppText>
                <View style={styles.cardRow}>
                  <LpPoints points={task.lifepoints} size="xs" style={styles.flex} />
                  <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={30} />
                </View>
              </Pressable>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "board" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => board}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    board: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md,
      alignItems: "flex-start"
    },
    column: {
      width: COLUMN_WIDTH,
      padding: Spacing.sm,
      paddingBottom: Spacing.md,
      gap: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.55),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    columnHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.sm,
      paddingTop: Spacing.sm
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5
    },
    count: {
      minWidth: 26,
      alignItems: "center",
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: Spacing.borderRadius.full
    },
    card: {
      gap: Spacing.sm,
      padding: Spacing.md,
      paddingTop: Spacing.md + 4,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: theme.secondary,
      boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.25)"
    },
    tape: {
      position: "absolute",
      top: -6,
      alignSelf: "center",
      width: 56,
      height: 14,
      borderRadius: 2
    },
    cardRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.8
    }
  });

export default BoardVariant;
