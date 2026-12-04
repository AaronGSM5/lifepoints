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

import { categoryBalance, categoryTone } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 30 · Balance: Wie ausgewogen ist dein Tun? Jede Kategorie ist ein Balken mit deinen Erledigungen.
// Die schwächste Kategorie steht als Tipp oben; antippen eines Balkens zeigt dessen Tasks.
const BalanceVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { groups, completedCounts, openTask, track, isTracked, completionCount } = catalog;
  const balance = useMemo(() => categoryBalance(groups, completedCounts), [groups, completedCounts]);
  const [selected, setSelected] = useState(null);
  const active = balance.rows.find((row) => row.category === selected) ?? balance.weakest;

  const chart = (
    <View style={styles.chartBlock}>
      {balance.weakest && (
        <View style={[styles.tip, { borderColor: addOpacity(categoryTone(balance.weakest.category), 0.5) }]}>
          <Icon name="bulb" size={20} color={categoryTone(balance.weakest.category)} />
          <AppText style={styles.flex}>
            {t("catalogVariants.balanceTip", {
              category: t(`categories.${balance.weakest.category}`, balance.weakest.category)
            })}
          </AppText>
        </View>
      )}
      <View style={styles.chart}>
        {balance.rows.map((row) => {
          const tone = categoryTone(row.category);
          const isActive = row.category === active?.category;
          return (
            <Pressable
              key={row.category}
              onPress={() => setSelected(row.category)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={styles.column}
            >
              <AppText type="caption" bold style={isActive && { color: tone }}>
                {row.done}
              </AppText>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    {
                      height: `${Math.max(4, row.share * 100)}%`,
                      backgroundColor: isActive ? tone : addOpacity(tone, 0.45)
                    }
                  ]}
                />
              </View>
              <AppText type="caption" numberOfLines={1} style={[styles.columnLabel, isActive && styles.activeLabel]}>
                {t(`categories.${row.category}`, row.category)}
              </AppText>
              <AppText type="caption" style={styles.tried}>
                {row.tried}/{row.total}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {active && (
        <AppText type="title" style={{ color: categoryTone(active.category) }}>
          {t(`categories.${active.category}`, active.category)}
        </AppText>
      )}
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={active?.tasks ?? []}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <>
          {header}
          {chart}
        </>
      }
      contentContainerStyle={styles.content}
      renderItem={({ item: task }) => {
        const tone = categoryTone(active.category);
        const count = completionCount(task);
        return (
          <Pressable
            onPress={() => openTask(task)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <TaskGlyph icon={task.icon} tone={tone} size={44} />
            <View style={styles.flex}>
              <AppText bold numberOfLines={1}>
                {t(task.title)}
              </AppText>
              <AppText type="caption">
                {count ? t("catalogVariants.timesDone", { count }) : t("catalogVariants.untried")}
              </AppText>
            </View>
            <LpPoints points={task.lifepoints} size="xs" />
            <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={32} />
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
    chartBlock: {
      gap: Spacing.md,
      marginBottom: Spacing.xs
    },
    tip: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      borderWidth: 1,
      backgroundColor: theme.glas
    },
    chart: {
      flexDirection: "row",
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    column: {
      flex: 1,
      alignItems: "center",
      gap: Spacing.xs
    },
    track: {
      width: "70%",
      height: 120,
      justifyContent: "flex-end",
      borderRadius: Spacing.borderRadius.sm,
      backgroundColor: theme.glas,
      overflow: "hidden"
    },
    fill: {
      width: "100%",
      borderRadius: Spacing.borderRadius.sm
    },
    columnLabel: {
      fontSize: 11
    },
    activeLabel: {
      color: theme.text
    },
    tried: {
      fontSize: 10
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: addOpacity(theme.primary, 0.6),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    flex: {
      flex: 1,
      gap: 2
    },
    pressed: {
      opacity: 0.75
    }
  });

export default BalanceVariant;
