import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { buildTreemap, categoryTone } from "../catalogHelpers";

const MIN_ROW = 68;
const EXTRA_ROW = 64;

// 17 · LP-Karte (Treemap): Fläche = Punkte. Jede Kategorie ist ein Block, jeder Task eine Fläche,
// deren Breite seinem LP-Anteil in der Zeile entspricht. Man sieht sofort, wo die meisten Punkte liegen.
const TreemapVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, isTracked } = catalog;
  const map = useMemo(() => buildTreemap(tasks), [tasks]);
  const totalLp = map.reduce((sum, group) => sum + group.totalLp, 0) || 1;
  // Zeilenhöhe wächst mit der LP-Summe der Zeile, damit auch die Höhe die Punkte zeigt
  const maxRowWeight = Math.max(1, ...map.flatMap((group) => group.rows.map((row) => row.weight)));

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={map}
      keyExtractor={(item) => item.category}
      ListHeaderComponent={header}
      contentContainerStyle={styles.content}
      renderItem={({ item: group }) => {
        const tone = categoryTone(group.category);
        return (
          <View style={styles.block}>
            <View style={styles.blockHead}>
              <AppText type="caption" bold style={[styles.kicker, { color: tone }]}>
                {t(`categories.${group.category}`, group.category)}
              </AppText>
              <AppText type="caption">
                {group.totalLp} LP · {Math.round((group.totalLp / totalLp) * 100)} %
              </AppText>
            </View>
            {group.rows.map((row, rowIndex) => (
              <View key={rowIndex} style={[styles.row, { height: MIN_ROW + (row.weight / maxRowWeight) * EXTRA_ROW }]}>
                {row.items.map((task) => {
                  const share = (task.lifepoints || 1) / (row.weight || 1);
                  const big = share > 0.4;
                  return (
                    <Pressable
                      key={task.id}
                      onPress={() => openTask(task)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.tile,
                        {
                          flexGrow: task.lifepoints || 1,
                          backgroundColor: addOpacity(tone, 0.12 + (task.lifepoints / 100) * 0.22),
                          borderColor: isTracked(task) ? MyTheme.primaryAccent : addOpacity(tone, 0.45)
                        },
                        pressed && styles.pressed
                      ]}
                    >
                      <View style={styles.tileTop}>
                        <Icon name={task.icon} size={big ? 20 : 16} color={MyTheme.text} />
                        <AppText type="caption" bold style={styles.lp}>
                          {task.lifepoints}
                        </AppText>
                      </View>
                      <AppText bold numberOfLines={2} style={big ? styles.titleBig : styles.titleSmall}>
                        {t(task.title)}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            ))}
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
    block: {
      gap: 4,
      marginBottom: Spacing.lg
    },
    blockHead: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: Spacing.xs
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.2
    },
    row: {
      flexDirection: "row",
      gap: 4
    },
    tile: {
      flexBasis: 0,
      padding: Spacing.sm,
      borderRadius: Spacing.borderRadius.sm,
      borderWidth: 1,
      justifyContent: "space-between"
    },
    tileTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center"
    },
    lp: {
      color: theme.text
    },
    titleBig: {
      fontSize: 15,
      lineHeight: 19
    },
    titleSmall: {
      fontSize: 13,
      lineHeight: 16
    },
    pressed: {
      opacity: 0.75
    }
  });

export default TreemapVariant;
