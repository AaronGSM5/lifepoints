import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 08 · Kategorie-Mosaik: erst die Kategorie als große Kachel wählen (Anzahl, LP-Summe),
// dann blättert man durch große Karten dieser Kategorie
const MosaicVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { width } = useWindowDimensions();
  const { groups, openTask, track, instaTrack, isTracked } = catalog;
  const [selected, setSelected] = useState(null);
  const active = groups.find((group) => group.category === selected) ?? groups[0];
  const cardWidth = width - Spacing.md * 2 - Spacing.xl;

  if (!active) return null;
  const activeTone = categoryTone(active.category);

  const tiles = (
    <View style={styles.grid}>
      {groups.map((group) => {
        const tone = categoryTone(group.category);
        const isActive = group.category === active.category;
        return (
          <Pressable
            key={group.category}
            onPress={() => setSelected(group.category)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: addOpacity(tone, isActive ? 0.24 : 0.08),
                borderColor: addOpacity(tone, isActive ? 0.9 : 0.25)
              },
              pressed && styles.pressed
            ]}
          >
            <TaskGlyph icon={group.icon} tone={tone} size={36} filled={isActive} />
            <View>
              <AppText type="title">{t(`categories.${group.category}`, group.category)}</AppText>
              <AppText type="caption">
                {t("catalogVariants.tasksCount", { count: group.count })} · {group.totalLp} LP
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  const pager = (
    <View style={styles.pagerSection}>
      <View style={styles.pagerHead}>
        <View style={[styles.bar, { backgroundColor: activeTone }]} />
        <AppText type="h2">{t(`categories.${active.category}`, active.category)}</AppText>
      </View>
      <FlatList
        key={active.category}
        horizontal
        data={active.tasks}
        keyExtractor={(task) => String(task.id)}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + Spacing.md}
        decelerationRate="fast"
        contentContainerStyle={styles.pager}
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => openTask(item)}
            accessibilityRole="button"
            style={[styles.card, { width: cardWidth, borderColor: addOpacity(activeTone, 0.4) }]}
          >
            <View style={styles.cardTop}>
              <TaskGlyph icon={item.icon} tone={activeTone} size={56} />
              <AppText type="caption">
                {index + 1} / {active.tasks.length}
              </AppText>
            </View>
            <AppText type="h2" numberOfLines={2}>
              {t(item.title)}
            </AppText>
            <AppText style={styles.muted} numberOfLines={3}>
              {t(item.description)}
            </AppText>
            <View style={styles.cardFooter}>
              <LpPoints points={item.lifepoints} size="small" />
              <View style={styles.actions}>
                <TrackToggle tracked={isTracked(item)} onPress={() => track(item)} size={40} />
                <AppButton size="sm" title={t("catalogVariants.doneNow")} onPress={() => instaTrack(item)} />
              </View>
            </View>
          </Pressable>
        )}
      />
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "tiles" }, { id: "pager" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={({ item }) => (item.id === "tiles" ? tiles : pager)}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md
    },
    tile: {
      flexGrow: 1,
      flexBasis: "45%",
      minHeight: 120,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      justifyContent: "space-between",
      gap: Spacing.sm
    },
    pagerSection: {
      marginTop: Spacing.lg,
      gap: Spacing.md
    },
    pagerHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md
    },
    bar: {
      width: 4,
      height: 24,
      borderRadius: 2
    },
    pager: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md
    },
    card: {
      minHeight: 260,
      padding: Spacing.lg,
      gap: Spacing.sm,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      backgroundColor: theme.primary
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      marginBottom: Spacing.sm
    },
    cardFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: "auto"
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    muted: {
      color: theme.muted
    },
    pressed: {
      opacity: 0.8
    }
  });

export default MosaicVariant;
