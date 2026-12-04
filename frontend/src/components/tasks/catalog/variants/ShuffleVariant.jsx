import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

import { categoryTone, primaryCategory } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// Wartezeiten zwischen den Wechseln: erst schnell, dann langsamer bis zum Stillstand
const SPIN_DELAYS = [60, 60, 70, 70, 80, 90, 110, 130, 160, 200, 250, 320];

// 12 · Glücksrad: Wer nicht wählen mag, dreht. Das Fenster rattert durch die Tasks und bleibt bei einem stehen;
// die letzten Treffer bleiben darunter sichtbar.
const ShuffleVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, instaTrack, isTracked } = catalog;
  const [shown, setShown] = useState(null);
  const [result, setResult] = useState(null);
  const [spinning, setSpinning] = useState(false);
  const [history, setHistory] = useState([]);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const spin = useCallback(() => {
    if (!tasks.length || spinning) return;
    setSpinning(true);
    setResult(null);
    let elapsed = 0;
    let last = null;
    SPIN_DELAYS.forEach((delay, step) => {
      elapsed += delay;
      timers.current.push(
        setTimeout(() => {
          let next = tasks[Math.floor(Math.random() * tasks.length)];
          if (tasks.length > 1 && next.id === last?.id) next = tasks[(tasks.indexOf(next) + 1) % tasks.length];
          last = next;
          setShown(next);
          triggerHaptic();
          if (step === SPIN_DELAYS.length - 1) {
            setResult(next);
            setSpinning(false);
            setHistory((prev) => [next, ...prev.filter((task) => task.id !== next.id)].slice(0, 4));
            triggerHaptic("success");
          }
        }, elapsed)
      );
    });
  }, [tasks, spinning]);

  const display = shown;
  const tone = display ? categoryTone(primaryCategory(display)) : MyTheme.primaryAccent;

  const body = (
    <View style={styles.wrapper}>
      <View style={[styles.machine, { borderColor: addOpacity(tone, 0.6) }]}>
        <View style={styles.window}>
          {display ? (
            <>
              <TaskGlyph icon={display.icon} tone={tone} size={88} round filled={Boolean(result)} />
              <AppText type="h2" style={styles.center} numberOfLines={2}>
                {t(display.title)}
              </AppText>
              <AppText type="caption" bold style={[styles.kicker, { color: tone }]}>
                {t(`categories.${primaryCategory(display)}`, primaryCategory(display))}
              </AppText>
            </>
          ) : (
            <>
              <View style={styles.questionMark}>
                <AppText type="h1" style={{ color: MyTheme.gold }}>
                  ?
                </AppText>
              </View>
              <AppText type="title" style={styles.center}>
                {t("catalogVariants.shuffleIdle")}
              </AppText>
            </>
          )}
        </View>
        <View style={styles.leds}>
          {SPIN_DELAYS.slice(0, 7).map((_, i) => (
            <View key={i} style={[styles.led, spinning && i % 2 === 0 && styles.ledOn]} />
          ))}
        </View>
      </View>

      {result ? (
        <View style={styles.resultCard}>
          <AppText style={styles.muted}>{t(result.description)}</AppText>
          <View style={styles.resultFooter}>
            <LpPoints points={result.lifepoints} size="small" />
            <View style={styles.actions}>
              <TrackToggle tracked={isTracked(result)} onPress={() => track(result)} size={40} />
              <AppButton size="sm" title={t("catalogVariants.doneNow")} onPress={() => instaTrack(result)} />
            </View>
          </View>
        </View>
      ) : null}

      <AppButton
        title={result ? t("catalogVariants.shuffleAgain") : t("catalogVariants.shuffleSpin")}
        icon={<Icon name="gamingCat" size={18} color={MyTheme.background} />}
        onPress={spin}
        disabled={spinning}
        size="lg"
        fullWidth
      />

      {history.length > 1 && (
        <View style={styles.history}>
          <AppText type="caption" bold>
            {t("catalogVariants.shuffleHistory")}
          </AppText>
          {history.slice(1).map((task) => (
            <Pressable
              key={task.id}
              onPress={() => openTask(task)}
              style={styles.historyRow}
              accessibilityRole="button"
            >
              <TaskGlyph icon={task.icon} tone={categoryTone(primaryCategory(task))} size={32} round />
              <AppText style={styles.flex} numberOfLines={1}>
                {t(task.title)}
              </AppText>
              <Icon name="right" size={18} color={MyTheme.muted} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "shuffle" }]}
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
      gap: Spacing.lg
    },
    machine: {
      borderRadius: Spacing.borderRadius.lg + 8,
      borderWidth: 2,
      padding: Spacing.md,
      backgroundColor: theme.primary,
      gap: Spacing.md
    },
    window: {
      minHeight: 260,
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.md,
      padding: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: theme.background
    },
    questionMark: {
      width: 88,
      height: 88,
      borderRadius: 44,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: addOpacity(theme.gold, 0.12),
      borderWidth: 1,
      borderColor: addOpacity(theme.gold, 0.4)
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.2
    },
    leds: {
      flexDirection: "row",
      justifyContent: "center",
      gap: Spacing.sm
    },
    led: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: theme.glas
    },
    ledOn: {
      backgroundColor: theme.gold
    },
    resultCard: {
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    resultFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between"
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    history: {
      gap: Spacing.sm
    },
    historyRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      paddingVertical: Spacing.xs
    },
    center: {
      textAlign: "center"
    },
    muted: {
      color: theme.muted
    },
    flex: {
      flex: 1
    }
  });

export default ShuffleVariant;
