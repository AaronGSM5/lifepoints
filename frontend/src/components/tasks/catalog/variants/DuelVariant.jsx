import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import { advanceDuel, categoryTone, duelChallenger, primaryCategory, startDuel, taskMinutes } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 21 · Duell: Zwei Tasks treten gegeneinander an, du wählst den besseren. Der Gewinner bleibt stehen,
// bis ihn einer schlägt; am Ende steht dein Favorit des Tages.
const DuelVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, instaTrack, isTracked } = catalog;
  const [seed, setSeed] = useState(() => String(Date.now()));
  const initial = useMemo(() => startDuel(tasks, seed), [tasks, seed]);
  const [state, setState] = useState(initial);
  const current = state.order === initial.order ? state : initial;
  const challenger = duelChallenger(current);

  const choose = useCallback(
    (winner) => {
      triggerHaptic();
      setState(advanceDuel(current, winner));
    },
    [current]
  );

  const restart = () => setSeed(String(Date.now()));

  const fighter = (task, side) => {
    const tone = categoryTone(primaryCategory(task));
    const isChampion = side === "champion";
    return (
      <Pressable
        key={`${side}_${task.id}`}
        onPress={() => choose(side)}
        accessibilityRole="button"
        accessibilityLabel={t("catalogVariants.duelPick", { title: t(task.title) })}
        style={({ pressed }) => [
          styles.fighter,
          { borderColor: addOpacity(tone, 0.55), backgroundColor: addOpacity(tone, 0.08) },
          pressed && styles.pressed
        ]}
      >
        {isChampion && current.rounds > 0 && (
          <View style={styles.crown}>
            <Icon name="trophy" size={14} color={MyTheme.background} outline={false} />
            <AppText type="caption" bold style={styles.crownText}>
              {t("catalogVariants.duelStreak", { count: current.rounds })}
            </AppText>
          </View>
        )}
        <TaskGlyph icon={task.icon} tone={tone} size={64} round />
        <AppText type="title" numberOfLines={2} style={styles.center}>
          {t(task.title)}
        </AppText>
        <AppText type="caption" numberOfLines={3} style={styles.center}>
          {t(task.description)}
        </AppText>
        <View style={styles.meta}>
          <AppText type="caption" bold style={{ color: tone }}>
            {task.lifepoints} LP
          </AppText>
          <AppText type="caption">· {t("catalogVariants.minutes", { count: taskMinutes(task) })}</AppText>
        </View>
      </Pressable>
    );
  };

  const winner = current.champion;
  const body = winner ? (
    <View style={styles.wrapper}>
      <AppText type="caption" style={styles.center}>
        {challenger
          ? t("catalogVariants.duelRound", { round: current.rounds + 1, total: Math.max(1, tasks.length - 1) })
          : t("catalogVariants.duelFinished")}
      </AppText>
      {challenger ? (
        <View style={styles.arena}>
          {fighter(winner, "champion")}
          <View style={styles.versus}>
            <AppText type="title" style={styles.versusText}>
              VS
            </AppText>
          </View>
          {fighter(challenger, "challenger")}
        </View>
      ) : (
        <View style={styles.final}>
          <Icon name="trophy" size={40} color={MyTheme.gold} outline={false} />
          <AppText type="caption" bold style={styles.kicker}>
            {t("catalogVariants.duelFavorite")}
          </AppText>
          <Pressable onPress={() => openTask(winner)} accessibilityRole="button" style={styles.finalTask}>
            <TaskGlyph icon={winner.icon} tone={categoryTone(primaryCategory(winner))} size={72} round filled />
            <AppText type="h2" style={styles.center}>
              {t(winner.title)}
            </AppText>
          </Pressable>
          <View style={styles.finalActions}>
            <LpPoints points={winner.lifepoints} size="small" />
            <TrackToggle tracked={isTracked(winner)} onPress={() => track(winner)} size={40} />
            <AppButton size="sm" title={t("catalogVariants.doneNow")} onPress={() => instaTrack(winner)} />
          </View>
        </View>
      )}
      <AppButton
        variant="ghost"
        title={t("catalogVariants.duelRestart")}
        icon={<Icon name="reset" size={16} color={MyTheme.text} />}
        onPress={restart}
      />
    </View>
  ) : null;

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "duel" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => body}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md
    },
    arena: {
      flexDirection: "row",
      alignItems: "stretch",
      gap: Spacing.sm
    },
    fighter: {
      flex: 1,
      alignItems: "center",
      gap: Spacing.sm,
      padding: Spacing.md,
      paddingTop: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1
    },
    crown: {
      position: "absolute",
      top: -12,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 2,
      borderRadius: Spacing.borderRadius.full,
      backgroundColor: theme.gold
    },
    crownText: {
      color: theme.background
    },
    versus: {
      alignSelf: "center",
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.secondaryAccent,
      marginHorizontal: -Spacing.md - 2,
      zIndex: 1
    },
    versusText: {
      color: "#fff",
      fontSize: 13
    },
    meta: {
      flexDirection: "row",
      gap: 4,
      marginTop: "auto"
    },
    final: {
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      borderColor: addOpacity(theme.gold, 0.5),
      backgroundColor: addOpacity(theme.gold, 0.06)
    },
    finalTask: {
      alignItems: "center",
      gap: Spacing.sm
    },
    finalActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md
    },
    kicker: {
      color: theme.gold,
      textTransform: "uppercase",
      letterSpacing: 1.2
    },
    center: {
      textAlign: "center"
    },
    pressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }]
    }
  });

export default DuelVariant;
