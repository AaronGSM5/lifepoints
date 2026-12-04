import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { buildDepartures, categoryTone, formatClock, primaryCategory } from "../catalogHelpers";
import TrackToggle from "../TrackToggle";

const BOARD = "#0b1020";
const AMBER = "#ffcc4d";

// 27 · Abfahrtstafel: Die nächsten Tasks als Anzeigetafel am Bahnsteig. Die Abfahrtszeiten reihen sich
// nach der Dauer der Tasks aneinander, das Gleis ist die Kategorie. Wer mitfahren will, steigt mit „+“ ein.
const DeparturesVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, groups, openTask, track, isTracked, completionCount } = catalog;
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(timer);
  }, []);

  // Neu planen nur, wenn die Viertelstunde wechselt, damit die Tafel nicht ständig springt;
  // geplant wird ab dem Ende der laufenden Viertelstunde, so liegt keine Abfahrt in der Vergangenheit
  const slot = Math.floor(now.getTime() / (15 * 60 * 1000));
  const departures = useMemo(
    () => buildDepartures(tasks, new Date((slot + 1) * 15 * 60 * 1000), 10),
    [tasks, slot]
  );

  const status = (task) => {
    if (completionCount(task) > 0) return { label: t("catalogVariants.departuresDone"), color: MyTheme.success };
    if (isTracked(task)) return { label: t("catalogVariants.departuresBoarded"), color: MyTheme.primaryAccentText };
    return { label: t("catalogVariants.departuresOnTime"), color: addOpacity(AMBER, 0.7) };
  };

  const board = (
    <View style={styles.board}>
      <View style={styles.boardHead}>
        <Icon name="time" size={18} color={AMBER} />
        <AppText bold style={[styles.amber, styles.flex]}>
          {t("catalogVariants.departuresTitle")}
        </AppText>
        <AppText bold style={[styles.amber, styles.clock]}>
          {formatClock(now)}
        </AppText>
      </View>
      <View style={styles.columns}>
        <AppText type="caption" style={[styles.colTime, styles.colLabel]}>
          {t("catalogVariants.departuresTime")}
        </AppText>
        <AppText type="caption" style={[styles.flex, styles.colLabel]}>
          {t("catalogVariants.departuresDestination")}
        </AppText>
        <AppText type="caption" style={[styles.colPlatform, styles.colLabel]}>
          {t("catalogVariants.departuresPlatform")}
        </AppText>
        <View style={styles.colAction} />
      </View>
      {departures.map(({ task, time, platform }, index) => {
        const tone = categoryTone(primaryCategory(task));
        const state = status(task);
        return (
          <Pressable
            key={`${task.id}_${index}`}
            onPress={() => openTask(task)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, index % 2 === 1 && styles.rowAlt, pressed && styles.pressed]}
          >
            <AppText bold style={[styles.amber, styles.colTime, styles.mono]}>
              {formatClock(time)}
            </AppText>
            <View style={styles.flex}>
              <AppText bold numberOfLines={1} style={styles.destination}>
                {t(task.title)}
              </AppText>
              <AppText type="caption" style={{ color: state.color }}>
                {state.label}
              </AppText>
            </View>
            <View style={[styles.colPlatform, styles.platform, { backgroundColor: tone }]}>
              <AppText bold style={styles.platformText}>
                {platform}
              </AppText>
            </View>
            <View style={styles.colAction}>
              <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={28} />
            </View>
          </Pressable>
        );
      })}
      <View style={styles.legend}>
        {groups.map((group, index) => (
          <View key={group.category} style={styles.legendItem}>
            <View style={[styles.legendBadge, { backgroundColor: categoryTone(group.category) }]}>
              <AppText type="caption" bold style={styles.platformText}>
                {index + 1}
              </AppText>
            </View>
            <AppText type="caption" style={styles.legendText}>
              {t(`categories.${group.category}`, group.category)}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "departures" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      contentContainerStyle={styles.content}
      renderItem={() => board}
    />
  );
};

const getStyles = () =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md
    },
    board: {
      backgroundColor: BOARD,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      borderColor: addOpacity(AMBER, 0.25),
      overflow: "hidden"
    },
    boardHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      padding: Spacing.md,
      borderBottomWidth: 1,
      borderColor: addOpacity(AMBER, 0.2)
    },
    amber: {
      color: AMBER
    },
    clock: {
      fontSize: 18,
      fontVariant: ["tabular-nums"]
    },
    mono: {
      fontVariant: ["tabular-nums"],
      letterSpacing: 1
    },
    columns: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs
    },
    colLabel: {
      color: addOpacity(AMBER, 0.55),
      textTransform: "uppercase",
      letterSpacing: 1,
      fontSize: 10
    },
    colTime: {
      width: 52
    },
    colPlatform: {
      width: 32,
      textAlign: "center"
    },
    colAction: {
      width: 32,
      alignItems: "center"
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm
    },
    rowAlt: {
      backgroundColor: "rgba(255,255,255,0.03)"
    },
    destination: {
      color: "#f8fafc"
    },
    platform: {
      height: 28,
      borderRadius: 6,
      alignItems: "center",
      justifyContent: "center"
    },
    platformText: {
      color: BOARD
    },
    legend: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.md,
      padding: Spacing.md,
      borderTopWidth: 1,
      borderColor: addOpacity(AMBER, 0.2)
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs
    },
    legendBadge: {
      width: 18,
      height: 18,
      borderRadius: 4,
      alignItems: "center",
      justifyContent: "center"
    },
    legendText: {
      color: "rgba(248,250,252,0.7)"
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.75
    }
  });

export default DeparturesVariant;
