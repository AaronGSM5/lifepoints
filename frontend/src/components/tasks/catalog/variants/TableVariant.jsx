import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone, primaryCategory, sortTasks } from "../catalogHelpers";

const COLUMNS = [
  { key: "title", flex: 1, align: "left", defaultDirection: "asc" },
  { key: "category", width: 74, align: "left", defaultDirection: "asc" },
  { key: "lp", width: 44, align: "right", defaultDirection: "desc" },
  { key: "done", width: 40, align: "right", defaultDirection: "desc" }
];

// 13 · Rangliste: nüchterne, sortierbare Tabelle für alle, die vergleichen wollen.
// Spaltenkopf antippen sortiert, nochmal antippen dreht die Richtung.
const TableVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, completedCounts, openTask, isTracked } = catalog;
  const [sort, setSort] = useState({ key: "lp", direction: "desc" });

  const rows = useMemo(
    () => sortTasks(tasks, sort.key, sort.direction, { completedCounts, translate: (value) => t(value) }),
    [tasks, sort, completedCounts, t]
  );

  const onSort = (column) =>
    setSort((prev) =>
      prev.key === column.key
        ? { key: column.key, direction: prev.direction === "asc" ? "desc" : "asc" }
        : { key: column.key, direction: column.defaultDirection }
    );

  const cellStyle = (column) => [
    column.flex ? { flex: column.flex } : { width: column.width },
    column.align === "right" && styles.right
  ];

  const tableHead = (
    <View>
      {header}
      <View style={styles.headRow}>
        <AppText type="caption" bold style={styles.rank}>
          #
        </AppText>
        {COLUMNS.map((column) => {
          const active = sort.key === column.key;
          return (
            <Pressable
              key={column.key}
              onPress={() => onSort(column)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.headCell, cellStyle(column), column.align === "right" && styles.headCellRight]}
            >
              <AppText type="caption" bold style={active && styles.activeHead}>
                {t(`catalogVariants.column.${column.key}`)}
              </AppText>
              {active && (
                <Icon name={sort.direction === "asc" ? "up" : "down"} size={14} color={MyTheme.primaryAccentText} />
              )}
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
      data={rows}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={tableHead}
      contentContainerStyle={styles.content}
      renderItem={({ item, index }) => {
        const category = primaryCategory(item);
        const tone = categoryTone(category);
        const done = completedCounts[String(item.id)] ?? 0;
        return (
          <Pressable
            onPress={() => openTask(item)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, index % 2 === 1 && styles.zebra, pressed && styles.pressed]}
          >
            <AppText
              type="caption"
              bold
              style={[styles.rank, index < 3 && sort.key === "lp" && { color: MyTheme.gold }]}
            >
              {index + 1}
            </AppText>
            <View style={[cellStyle(COLUMNS[0]), styles.titleCell]}>
              <Icon name={item.icon} size={16} color={tone} />
              <AppText numberOfLines={1} style={styles.flex}>
                {t(item.title)}
              </AppText>
              {isTracked(item) && <View style={styles.trackedDot} />}
            </View>
            <View style={cellStyle(COLUMNS[1])}>
              <View style={[styles.categoryTag, { backgroundColor: addOpacity(tone, 0.14) }]}>
                <AppText type="caption" numberOfLines={1} style={[styles.categoryText, { color: tone }]}>
                  {t(`categories.${category}`, category)}
                </AppText>
              </View>
            </View>
            <AppText bold style={[cellStyle(COLUMNS[2]), styles.lp]}>
              {item.lifepoints}
            </AppText>
            <AppText type="caption" style={cellStyle(COLUMNS[3])}>
              {done ? `${done}×` : "–"}
            </AppText>
          </Pressable>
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
    headRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.sm,
      paddingBottom: Spacing.sm,
      marginHorizontal: Spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.separator
    },
    headCell: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      paddingVertical: Spacing.xs
    },
    headCellRight: {
      justifyContent: "flex-end"
    },
    activeHead: {
      color: theme.primaryAccentText
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.sm + 4,
      borderRadius: Spacing.borderRadius.sm
    },
    zebra: {
      backgroundColor: theme.glas
    },
    rank: {
      width: 22,
      fontVariant: ["tabular-nums"]
    },
    titleCell: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    trackedDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.primaryAccent
    },
    categoryTag: {
      alignSelf: "flex-start",
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: Spacing.borderRadius.sm
    },
    categoryText: {
      fontSize: 11,
      lineHeight: 14
    },
    lp: {
      color: theme.primaryAccentText,
      fontVariant: ["tabular-nums"]
    },
    right: {
      textAlign: "right"
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.7
    }
  });

export default TableVariant;
