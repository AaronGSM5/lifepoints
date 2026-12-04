import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { buildBentoRows, categoryTone, primaryCategory, sortByCategory } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 03 · Bento: Kachel-Mosaik in Kategorie-Farben; breite Kacheln zeigen die Beschreibung
const BentoVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked } = catalog;

  const rows = useMemo(
    () => buildBentoRows(sortByCategory(tasks)).map((row, index) => ({ ...row, id: `bento_${index}` })),
    [tasks]
  );

  const renderTile = (task, wide) => {
    const category = primaryCategory(task);
    const tone = categoryTone(category);
    return (
      <Pressable
        key={task.id}
        onPress={() => openTask(task)}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.tile,
          wide ? styles.wide : styles.half,
          { backgroundColor: addOpacity(tone, 0.12), borderColor: addOpacity(tone, 0.35) },
          pressed && styles.pressed
        ]}
      >
        <View style={styles.tileTop}>
          <TaskGlyph icon={task.icon} tone={tone} size={wide ? 48 : 40} />
          {wide ? (
            <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={34} />
          ) : (
            <LpPoints points={task.lifepoints} size="xs" />
          )}
        </View>
        <View style={styles.tileBottom}>
          <AppText type="caption" bold style={[styles.kicker, { color: tone }]}>
            {t(`categories.${category}`, category)}
          </AppText>
          <AppText bold numberOfLines={2} style={wide ? styles.wideTitle : undefined}>
            {t(task.title)}
          </AppText>
          {wide && (
            <View style={styles.wideFooter}>
              <AppText type="caption" numberOfLines={2} style={styles.flex}>
                {t(task.description)}
              </AppText>
              <LpPoints points={task.lifepoints} size="small" />
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={rows}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => (
        <View style={styles.row}>{item.items.map((task) => renderTile(task, item.type === "wide"))}</View>
      )}
    />
  );
};

const getStyles = () =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md
    },
    row: {
      flexDirection: "row",
      gap: Spacing.md,
      marginBottom: Spacing.md
    },
    tile: {
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      padding: Spacing.md,
      justifyContent: "space-between",
      gap: Spacing.md
    },
    wide: {
      flex: 1,
      minHeight: 170
    },
    half: {
      flex: 1,
      aspectRatio: 1
    },
    tileTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between"
    },
    tileBottom: {
      gap: 2
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1,
      fontSize: 11
    },
    wideTitle: {
      fontSize: 20,
      lineHeight: 26
    },
    wideFooter: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: Spacing.md,
      marginTop: Spacing.xs
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }]
    }
  });

export default BentoVariant;
