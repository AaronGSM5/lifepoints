import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 02 · Kompaktliste: aufklappbare Kategorien, dichte Zeilen mit Beschreibung und „+“ zum Tracken
const ListVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { groups, openTask, track, isTracked } = catalog;
  const [collapsed, setCollapsed] = useState(() => new Set());

  const toggle = useCallback((category) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  }, []);

  // Abschnitte als flache Liste: Kopf, dann (falls offen) die Zeilen der Kategorie
  const rows = useMemo(
    () =>
      groups.flatMap((group) => {
        const head = { id: `head_${group.category}`, type: "head", group };
        if (collapsed.has(group.category)) return [head];
        return [
          head,
          ...group.tasks.map((task, index) => ({
            id: `${group.category}_${task.id}`,
            type: "task",
            task,
            tone: categoryTone(group.category),
            isLast: index === group.tasks.length - 1
          }))
        ];
      }),
    [groups, collapsed]
  );

  const renderItem = ({ item }) => {
    if (item.type === "head") {
      const { group } = item;
      const isOpen = !collapsed.has(group.category);
      return (
        <Pressable
          onPress={() => toggle(group.category)}
          accessibilityRole="button"
          accessibilityState={{ expanded: isOpen }}
          style={[styles.head, !isOpen && styles.headClosed]}
        >
          <View style={[styles.dot, { backgroundColor: categoryTone(group.category) }]} />
          <AppText type="title" style={styles.headTitle}>
            {t(`categories.${group.category}`, group.category)}
          </AppText>
          <AppText type="caption">
            {t("catalogVariants.tasksCount", { count: group.count })} · {group.totalLp} LP
          </AppText>
          <Icon name={isOpen ? "up" : "down"} size={20} color={MyTheme.muted} />
        </Pressable>
      );
    }

    const { task, tone, isLast } = item;
    return (
      <Pressable
        onPress={() => openTask(task)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.row, isLast && styles.rowLast, pressed && styles.pressed]}
      >
        <TaskGlyph icon={task.icon} tone={tone} size={44} />
        <View style={styles.rowText}>
          <AppText bold numberOfLines={1}>
            {t(task.title)}
          </AppText>
          <AppText type="caption" numberOfLines={1}>
            {t(task.description)}
          </AppText>
        </View>
        <LpPoints points={task.lifepoints} size="xs" />
        <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={32} />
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
      renderItem={renderItem}
      contentContainerStyle={styles.content}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md
    },
    head: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.md,
      marginTop: Spacing.md,
      backgroundColor: addOpacity(theme.primary, 0.8),
      borderTopLeftRadius: Spacing.borderRadius.lg,
      borderTopRightRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: theme.inputBorder
    },
    headClosed: {
      borderBottomWidth: 1,
      borderBottomLeftRadius: Spacing.borderRadius.lg,
      borderBottomRightRadius: Spacing.borderRadius.lg
    },
    headTitle: {
      flex: 1
    },
    dot: {
      width: 10,
      height: 10,
      borderRadius: 5
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm + 2,
      backgroundColor: addOpacity(theme.primary, 0.5),
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderTopWidth: 1,
      borderColor: theme.inputBorder,
      borderTopColor: theme.separator
    },
    rowLast: {
      borderBottomWidth: 1,
      borderBottomLeftRadius: Spacing.borderRadius.lg,
      borderBottomRightRadius: Spacing.borderRadius.lg,
      paddingBottom: Spacing.md
    },
    rowText: {
      flex: 1,
      gap: 2
    },
    pressed: {
      opacity: 0.75
    }
  });

export default ListVariant;
