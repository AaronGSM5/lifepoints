import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { buildPath, categoryTone, primaryCategory } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";

const NODE = 68;

// 07 · Pfad: alle Tasks als Weg von wenig zu viel LP. Schon erledigte Knoten leuchten,
// getrackte haben einen Ring. Oben der Fortschritt „x von y entdeckt“.
const PathVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, isTracked, completionCount } = catalog;

  const path = useMemo(() => buildPath(tasks), [tasks]);
  const discovered = useMemo(
    () => path.filter(({ task }) => completionCount(task) > 0).length,
    [path, completionCount]
  );
  const progress = path.length ? discovered / path.length : 0;
  const [width, setWidth] = useState(320);
  // Knoten-Position: 0 = links, 1 = Mitte, 2 = rechts
  const nodeX = useCallback((offset) => (offset * (width - NODE)) / 2, [width]);

  const listHeader = (
    <View>
      {header}
      <View style={styles.progressCard}>
        <View style={styles.progressText}>
          <AppText bold>{t("catalogVariants.pathProgress", { done: discovered, total: path.length })}</AppText>
          <AppText type="caption">{t("catalogVariants.pathHint")}</AppText>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]} />
        </View>
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={path}
      keyExtractor={(item) => String(item.task.id)}
      ListHeaderComponent={listHeader}
      contentContainerStyle={styles.content}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width - Spacing.lg * 2)}
      renderItem={({ item, index }) => {
        const { task, step, offset } = item;
        const tone = categoryTone(primaryCategory(task));
        const done = completionCount(task) > 0;
        const tracked = isTracked(task);
        const nextOffset = path[index + 1]?.offset;
        const x = nodeX(offset);
        // Beschriftung auf der Seite mit mehr Platz
        const labelOnLeft = offset === 2;
        const labelStyle = labelOnLeft
          ? { right: width - x + Spacing.md, left: 0 }
          : { left: x + NODE + Spacing.md, right: 0 };

        return (
          <View>
            <Pressable
              onPress={() => openTask(task)}
              accessibilityRole="button"
              accessibilityLabel={t(task.title)}
              style={styles.stepRow}
            >
              <View style={[styles.node, { left: x }]}>
                <TaskGlyph
                  icon={task.icon}
                  tone={done ? MyTheme.primaryAccent : tone}
                  size={NODE}
                  round
                  filled={done}
                  ringColor={tracked ? MyTheme.secondaryAccent : undefined}
                />
                <View style={[styles.stepBadge, done && styles.stepBadgeDone]}>
                  {done ? (
                    <Icon name="checkmark" size={12} color={MyTheme.background} outline={false} />
                  ) : (
                    <AppText type="caption" bold style={styles.stepText}>
                      {step}
                    </AppText>
                  )}
                </View>
              </View>
              <View style={[styles.label, labelStyle]}>
                <AppText bold numberOfLines={2} style={labelOnLeft && styles.alignRight}>
                  {t(task.title)}
                </AppText>
                <AppText type="caption" style={labelOnLeft && styles.alignRight}>
                  {task.lifepoints} LP{tracked ? ` · ${t("catalogVariants.inToday")}` : ""}
                </AppText>
              </View>
            </Pressable>
            {nextOffset !== undefined && (
              <View style={styles.connector}>
                {[1, 2, 3].map((dot) => {
                  const from = x + NODE / 2;
                  const to = nodeX(nextOffset) + NODE / 2;
                  return (
                    <View key={dot} style={[styles.dot, { left: from + ((to - from) * dot) / 4 - 3, top: dot * 11 }]} />
                  );
                })}
              </View>
            )}
          </View>
        );
      }}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.lg
    },
    progressCard: {
      gap: Spacing.sm,
      padding: Spacing.md,
      marginBottom: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    progressText: {
      gap: 2
    },
    track: {
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.glas,
      overflow: "hidden"
    },
    fill: {
      height: "100%",
      borderRadius: 4,
      backgroundColor: theme.primaryAccent
    },
    stepRow: {
      height: NODE,
      justifyContent: "center"
    },
    node: {
      position: "absolute",
      top: 0
    },
    label: {
      position: "absolute",
      gap: 2
    },
    alignRight: {
      textAlign: "right"
    },
    stepBadge: {
      position: "absolute",
      top: -2,
      right: -2,
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    stepBadgeDone: {
      backgroundColor: theme.primaryAccent,
      borderColor: theme.primaryAccent
    },
    stepText: {
      fontSize: 11,
      lineHeight: 14
    },
    connector: {
      height: 44
    },
    dot: {
      position: "absolute",
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: addOpacity(theme.muted, 0.6)
    }
  });

export default PathVariant;
