import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { buildOrbit, categoryTone, primaryCategory, sortByCategory } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

const NODE = 46;

// 11 · Orbit: alle Tasks kreisen auf zwei Ringen um die Mitte. Antippen holt einen Task ins Zentrum,
// darunter erscheint seine Karte. Nach Kategorie sortiert, daher bilden die Farben Bögen.
const OrbitVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { width } = useWindowDimensions();
  const { tasks, openTask, track, instaTrack, isTracked } = catalog;
  const [selectedId, setSelectedId] = useState(null);

  const size = Math.min(width, 520) - Spacing.md * 2;
  const center = size / 2;
  const radii = [size * 0.25, size * 0.43];
  const orbit = useMemo(() => buildOrbit(sortByCategory(tasks), Math.min(6, Math.ceil(tasks.length / 2.5))), [tasks]);
  const selected = tasks.find((task) => task.id === selectedId) ?? null;
  const selectedTone = selected ? categoryTone(primaryCategory(selected)) : MyTheme.primaryAccent;

  const stage = (
    <View style={[styles.stage, { width: size, height: size }]}>
      {radii.map((radius) => (
        <View
          key={radius}
          style={[
            styles.ring,
            { width: radius * 2, height: radius * 2, borderRadius: radius, left: center - radius, top: center - radius }
          ]}
        />
      ))}
      <View style={[styles.core, { left: center - 54, top: center - 54, borderColor: addOpacity(selectedTone, 0.6) }]}>
        {selected ? (
          <TaskGlyph icon={selected.icon} tone={selectedTone} size={72} round filled />
        ) : (
          <>
            <AppText type="h2">{tasks.length}</AppText>
            <AppText type="caption">{t("catalogVariants.orbitCore")}</AppText>
          </>
        )}
      </View>
      {orbit.map(({ task, ring, angle }) => {
        const tone = categoryTone(primaryCategory(task));
        const isSelected = task.id === selectedId;
        const x = center + radii[ring] * Math.cos(angle) - NODE / 2;
        const y = center + radii[ring] * Math.sin(angle) - NODE / 2;
        return (
          <Pressable
            key={task.id}
            onPress={() => setSelectedId(isSelected ? null : task.id)}
            accessibilityRole="button"
            accessibilityLabel={t(task.title)}
            accessibilityState={{ selected: isSelected }}
            style={[styles.node, { left: x, top: y }, isSelected && styles.nodeSelected]}
          >
            <TaskGlyph
              icon={task.icon}
              tone={tone}
              size={NODE}
              round
              filled={isSelected}
              ringColor={isTracked(task) ? MyTheme.primaryAccent : undefined}
            />
          </Pressable>
        );
      })}
    </View>
  );

  const detail = selected ? (
    <View style={[styles.card, { borderColor: addOpacity(selectedTone, 0.5) }]}>
      <AppText type="caption" bold style={[styles.kicker, { color: selectedTone }]}>
        {t(`categories.${primaryCategory(selected)}`, primaryCategory(selected))}
      </AppText>
      <AppText type="h2">{t(selected.title)}</AppText>
      <AppText style={styles.muted}>{t(selected.description)}</AppText>
      <View style={styles.cardFooter}>
        <LpPoints points={selected.lifepoints} size="small" />
        <View style={styles.actions}>
          <AppButton
            variant="ghost"
            size="sm"
            title={t("catalogVariants.details")}
            onPress={() => openTask(selected)}
          />
          <TrackToggle tracked={isTracked(selected)} onPress={() => track(selected)} size={40} />
          <AppButton size="sm" title={t("catalogVariants.doneNow")} onPress={() => instaTrack(selected)} />
        </View>
      </View>
    </View>
  ) : (
    <AppText type="caption" style={styles.hint}>
      {t("catalogVariants.orbitHint")}
    </AppText>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "orbit" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => (
        <View style={styles.wrapper}>
          {stage}
          {detail}
        </View>
      )}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: Spacing.md,
      alignItems: "center",
      gap: Spacing.lg
    },
    stage: {
      position: "relative"
    },
    ring: {
      position: "absolute",
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: theme.inputBorder
    },
    core: {
      position: "absolute",
      width: 108,
      height: 108,
      borderRadius: 54,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.primary,
      boxShadow: "0px 0px 24px rgba(47, 196, 146, 0.15)"
    },
    node: {
      position: "absolute"
    },
    nodeSelected: {
      transform: [{ scale: 1.15 }]
    },
    card: {
      alignSelf: "stretch",
      gap: Spacing.sm,
      padding: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      backgroundColor: theme.primary
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.2
    },
    muted: {
      color: theme.muted
    },
    cardFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: Spacing.sm,
      marginTop: Spacing.sm
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    hint: {
      textAlign: "center"
    }
  });

export default OrbitVariant;
