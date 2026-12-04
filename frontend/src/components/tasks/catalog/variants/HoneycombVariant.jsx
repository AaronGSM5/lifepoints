import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Polygon } from "react-native-svg";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { buildHoneycomb, categoryTone, primaryCategory, sortByCategory } from "../catalogHelpers";

const WIDE = 4;
const GAP = 4;

// Spitze oben: sechs Eckpunkte eines Hexagons mit Breite w und Höhe h
const hexPoints = (w, h, inset = 1) =>
  [
    [w / 2, inset],
    [w - inset, h / 4],
    [w - inset, (h * 3) / 4],
    [w / 2, h - inset],
    [inset, (h * 3) / 4],
    [inset, h / 4]
  ]
    .map(([x, y]) => `${x},${y}`)
    .join(" ");

// 35 · Waben: Die Tasks als Bienenwabe, nach Kategorie sortiert, sodass Farbinseln entstehen.
// Erledigte Waben sind mit Honig gefüllt, getrackte leuchten mint am Rand.
const HoneycombVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { width } = useWindowDimensions();
  const { tasks, groups, openTask, isTracked, completionCount } = catalog;
  const rows = useMemo(() => buildHoneycomb(sortByCategory(tasks), WIDE), [tasks]);

  const cellWidth = (width - Spacing.md * 2 - GAP * (WIDE - 1)) / WIDE;
  const cellHeight = cellWidth * 1.1547;
  const points = hexPoints(cellWidth, cellHeight);
  const filledCount = tasks.filter((task) => completionCount(task) > 0).length;

  const comb = (
    <View style={styles.wrapper}>
      <View style={styles.legend}>
        <View style={styles.legendItems}>
          {groups.map((group) => (
            <View key={group.category} style={styles.legendItem}>
              <View style={[styles.legendHex, { backgroundColor: categoryTone(group.category) }]} />
              <AppText type="caption">{t(`categories.${group.category}`, group.category)}</AppText>
            </View>
          ))}
        </View>
        <AppText type="caption" bold style={{ color: MyTheme.gold }}>
          {t("catalogVariants.honeycombFilled", { done: filledCount, total: tasks.length })}
        </AppText>
      </View>
      <View style={styles.comb}>
        {rows.map((row, rowIndex) => (
          <View
            key={rowIndex}
            style={[
              styles.row,
              {
                marginTop: rowIndex === 0 ? 0 : -cellHeight / 4 + GAP,
                paddingLeft: rowIndex % 2 === 1 ? (cellWidth + GAP) / 2 : 0
              }
            ]}
          >
            {row.map((task) => {
              const tone = categoryTone(primaryCategory(task));
              const done = completionCount(task) > 0;
              const tracked = isTracked(task);
              return (
                <Pressable
                  key={task.id}
                  onPress={() => openTask(task)}
                  accessibilityRole="button"
                  accessibilityLabel={t(task.title)}
                  style={({ pressed }) => [{ width: cellWidth, height: cellHeight }, pressed && styles.pressed]}
                >
                  <Svg width={cellWidth} height={cellHeight} style={StyleSheet.absoluteFill}>
                    <Polygon
                      points={points}
                      fill={done ? addOpacity(MyTheme.gold, 0.35) : addOpacity(tone, 0.14)}
                      stroke={tracked ? MyTheme.primaryAccent : addOpacity(tone, 0.6)}
                      strokeWidth={tracked ? 2.5 : 1}
                    />
                  </Svg>
                  <View style={styles.cellContent}>
                    <Icon name={task.icon} size={Math.round(cellWidth * 0.26)} color={done ? MyTheme.gold : tone} />
                    <AppText type="caption" bold numberOfLines={2} style={styles.cellText}>
                      {t(task.title)}
                    </AppText>
                    <AppText type="caption" style={styles.cellLp}>
                      {task.lifepoints}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <AppText type="caption" style={styles.center}>
        {t("catalogVariants.honeycombHint")}
      </AppText>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "honeycomb" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => comb}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md
    },
    legend: {
      gap: Spacing.sm
    },
    legendItems: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.md
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs
    },
    legendHex: {
      width: 10,
      height: 10,
      borderRadius: 3,
      transform: [{ rotate: "45deg" }]
    },
    comb: {
      paddingVertical: Spacing.sm
    },
    row: {
      flexDirection: "row",
      gap: GAP
    },
    cellContent: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: "16%",
      gap: 2
    },
    cellText: {
      color: theme.text,
      textAlign: "center",
      fontSize: 10,
      lineHeight: 12
    },
    cellLp: {
      fontSize: 9
    },
    center: {
      textAlign: "center"
    },
    pressed: {
      opacity: 0.7
    }
  });

export default HoneycombVariant;
