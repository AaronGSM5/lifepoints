import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone, pickTaskOfTheDay, taskMinutes } from "../catalogHelpers";
import TrackToggle from "../TrackToggle";

// 28 · Speisekarte: Der Katalog als Menü eines feinen Restaurants. Oben die Empfehlung des Hauses,
// darunter die Kategorien als Gänge; Punktlinien führen vom Gericht zum „Preis“ in LP.
const MenuVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, groups, openTask, track, isTracked, trackedIds, completedCounts } = catalog;
  const special = useMemo(
    () => pickTaskOfTheDay(tasks, { trackedIds, completedCounts }),
    [tasks, trackedIds, completedCounts]
  );

  const dish = (task) => (
    <View key={task.id} style={styles.dish}>
      <Pressable onPress={() => openTask(task)} accessibilityRole="button" style={styles.flex}>
        <View style={styles.dishLine}>
          <AppText bold numberOfLines={1} style={styles.dishTitle}>
            {t(task.title)}
          </AppText>
          <View style={styles.leader} />
          <AppText bold style={styles.price}>
            {task.lifepoints}
          </AppText>
        </View>
        <AppText type="caption" numberOfLines={2} style={styles.dishDescription}>
          {t(task.description)} · {t("catalogVariants.minutes", { count: taskMinutes(task) })}
        </AppText>
      </Pressable>
      <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={28} />
    </View>
  );

  const menu = (
    <View style={styles.menu}>
      <View style={styles.masthead}>
        <AppText type="caption" style={styles.kicker}>
          {t("catalogVariants.menuWelcome")}
        </AppText>
        <AppText type="h1" style={styles.restaurant}>
          {t("catalogVariants.menuTitle")}
        </AppText>
        <View style={styles.ornament}>
          <View style={styles.rule} />
          <Icon name="foodCat" size={16} color={MyTheme.gold} />
          <View style={styles.rule} />
        </View>
      </View>

      {special && (
        <Pressable onPress={() => openTask(special)} accessibilityRole="button" style={styles.special}>
          <AppText type="caption" bold style={styles.specialKicker}>
            {t("catalogVariants.menuSpecial")}
          </AppText>
          <AppText type="h2" style={styles.center}>
            {t(special.title)}
          </AppText>
          <AppText type="caption" style={styles.center}>
            {t(special.description)}
          </AppText>
          <AppText bold style={styles.price}>
            {special.lifepoints} LP
          </AppText>
        </Pressable>
      )}

      {groups.map((group, index) => (
        <View key={group.category} style={styles.course}>
          <AppText type="caption" style={styles.courseNumber}>
            {t("catalogVariants.menuCourse", { number: index + 1 })}
          </AppText>
          <AppText type="title" style={[styles.courseTitle, { color: categoryTone(group.category) }]}>
            {t(`categories.${group.category}`, group.category)}
          </AppText>
          {group.tasks.map(dish)}
        </View>
      ))}

      <AppText type="caption" style={styles.footnote}>
        {t("catalogVariants.menuFootnote")}
      </AppText>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "menu" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      contentContainerStyle={styles.content}
      renderItem={() => menu}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md
    },
    menu: {
      gap: Spacing.lg,
      padding: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      borderColor: addOpacity(theme.gold, 0.3),
      backgroundColor: addOpacity(theme.primary, 0.8)
    },
    masthead: {
      alignItems: "center",
      gap: Spacing.xs
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 3
    },
    restaurant: {
      textAlign: "center",
      letterSpacing: 1
    },
    ornament: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      width: "60%"
    },
    rule: {
      flex: 1,
      height: 1,
      backgroundColor: addOpacity(theme.gold, 0.5)
    },
    special: {
      alignItems: "center",
      gap: Spacing.xs,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: addOpacity(theme.gold, 0.6)
    },
    specialKicker: {
      color: theme.gold,
      textTransform: "uppercase",
      letterSpacing: 2
    },
    course: {
      gap: Spacing.md
    },
    courseNumber: {
      textAlign: "center",
      textTransform: "uppercase",
      letterSpacing: 2
    },
    courseTitle: {
      textAlign: "center",
      marginTop: -Spacing.sm
    },
    dish: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    dishLine: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: Spacing.xs
    },
    dishTitle: {
      flexShrink: 1
    },
    leader: {
      flex: 1,
      borderBottomWidth: 1,
      borderStyle: "dotted",
      borderColor: theme.muted,
      marginBottom: 5
    },
    price: {
      color: theme.gold,
      fontVariant: ["tabular-nums"]
    },
    dishDescription: {
      fontStyle: "italic"
    },
    footnote: {
      textAlign: "center",
      fontStyle: "italic"
    },
    center: {
      textAlign: "center"
    },
    flex: {
      flex: 1,
      gap: 2
    }
  });

export default MenuVariant;
