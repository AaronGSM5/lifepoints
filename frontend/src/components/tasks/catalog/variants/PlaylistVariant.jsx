import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import {
  categoryTone,
  formatTrackLength,
  primaryCategory,
  shuffleWithSeed,
  sumLp,
  sumMinutes,
  taskMinutes
} from "../catalogHelpers";

const ALL = "__all";

// 34 · Playlist: Jede Kategorie ist ein Mix, die Tasks sind Tracks mit Dauer. „Abspielen“ legt den nächsten
// offenen Track in Today, „Zufällig“ mischt die Reihenfolge. Getrackte Tracks „laufen“ (Equalizer-Symbol).
const PlaylistVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, groups, openTask, track, isTracked } = catalog;
  const [mixKey, setMixKey] = useState(ALL);
  const [shuffleSeed, setShuffleSeed] = useState(null);

  const mixes = useMemo(
    () => [
      { key: ALL, tasks, tone: MyTheme.primaryAccent, icon: "music" },
      ...groups.map((group) => ({
        key: group.category,
        tasks: group.tasks,
        tone: categoryTone(group.category),
        icon: group.icon
      }))
    ],
    [tasks, groups, MyTheme.primaryAccent]
  );
  const mix = mixes.find((entry) => entry.key === mixKey) ?? mixes[0];
  const tracks = useMemo(
    () => (shuffleSeed ? shuffleWithSeed(mix.tasks, shuffleSeed) : mix.tasks),
    [mix.tasks, shuffleSeed]
  );
  const nextTrack = tracks.find((task) => !isTracked(task));
  const mixName = (key) =>
    key === ALL ? t("catalogVariants.playlistAll") : t(`categories.${key}`, key);

  const top = (
    <View style={styles.top}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.covers}>
        {mixes.map((entry) => {
          const active = entry.key === mix.key;
          return (
            <Pressable
              key={entry.key}
              onPress={() => {
                triggerHaptic();
                setMixKey(entry.key);
                setShuffleSeed(null);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={styles.coverItem}
            >
              <View
                style={[
                  styles.cover,
                  { backgroundColor: addOpacity(entry.tone, 0.25), borderColor: active ? entry.tone : "transparent" }
                ]}
              >
                <View style={styles.coverGrid}>
                  {entry.tasks.slice(0, 4).map((task, i) => (
                    <View key={`${task.id}_${i}`} style={styles.coverCell}>
                      <Icon name={task.icon} size={18} color={entry.tone} />
                    </View>
                  ))}
                </View>
              </View>
              <AppText type="caption" bold numberOfLines={1} style={active && styles.activeText}>
                {mixName(entry.key)}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.mixHead}>
        <AppText type="caption" style={styles.kicker}>
          {t("catalogVariants.playlistMix")}
        </AppText>
        <AppText type="h1">{mixName(mix.key)}</AppText>
        <AppText type="caption">
          {t("catalogVariants.tasksCount", { count: tracks.length })} ·{" "}
          {t("catalogVariants.minutes", { count: sumMinutes(tracks) })} · {sumLp(tracks)} LP
        </AppText>
      </View>

      <View style={styles.controls}>
        <AppButton
          title={t("catalogVariants.playlistPlay")}
          icon={<Icon name="right" size={16} color={MyTheme.background} outline={false} />}
          onPress={() => nextTrack && track(nextTrack)}
          disabled={!nextTrack}
          style={styles.flex}
        />
        <AppButton
          variant="outline"
          title={t("catalogVariants.playlistShuffle")}
          icon={<Icon name="remix" size={16} color={MyTheme.text} />}
          onPress={() => setShuffleSeed(String(Date.now()))}
        />
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={tracks}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <>
          {header}
          {top}
        </>
      }
      contentContainerStyle={styles.content}
      renderItem={({ item: task, index }) => {
        const playing = isTracked(task);
        const tone = categoryTone(primaryCategory(task));
        return (
          <Pressable
            onPress={() => openTask(task)}
            onLongPress={() => track(task)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.track, pressed && styles.pressed]}
          >
            <View style={styles.trackNumber}>
              {playing ? (
                <View style={styles.eq}>
                  {[10, 16, 7].map((height, i) => (
                    <View key={i} style={[styles.eqBar, { height }]} />
                  ))}
                </View>
              ) : (
                <AppText type="caption" style={styles.number}>
                  {index + 1}
                </AppText>
              )}
            </View>
            <View style={styles.flex}>
              <AppText bold numberOfLines={1} style={playing && styles.activeText}>
                {t(task.title)}
              </AppText>
              <AppText type="caption" numberOfLines={1}>
                <AppText type="caption" style={{ color: tone }}>
                  ●{" "}
                </AppText>
                {t(`categories.${primaryCategory(task)}`, primaryCategory(task))} · {task.lifepoints} LP
              </AppText>
            </View>
            <AppText type="caption" style={styles.duration}>
              {formatTrackLength(taskMinutes(task))}
            </AppText>
          </Pressable>
        );
      }}
      ListFooterComponent={
        <AppText type="caption" style={styles.footer}>
          {t("catalogVariants.playlistHint")}
        </AppText>
      }
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md
    },
    top: {
      gap: Spacing.lg,
      marginBottom: Spacing.md
    },
    covers: {
      gap: Spacing.md
    },
    coverItem: {
      width: 96,
      gap: Spacing.xs
    },
    cover: {
      width: 96,
      height: 96,
      borderRadius: Spacing.borderRadius.md,
      borderWidth: 2,
      padding: Spacing.xs,
      justifyContent: "center"
    },
    coverGrid: {
      flexDirection: "row",
      flexWrap: "wrap"
    },
    coverCell: {
      width: "50%",
      aspectRatio: 1,
      alignItems: "center",
      justifyContent: "center"
    },
    mixHead: {
      gap: 2
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.5
    },
    controls: {
      flexDirection: "row",
      gap: Spacing.sm
    },
    track: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      paddingVertical: Spacing.sm + 2
    },
    trackNumber: {
      width: 24,
      alignItems: "center"
    },
    number: {
      fontVariant: ["tabular-nums"]
    },
    eq: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 2,
      height: 16
    },
    eqBar: {
      width: 3,
      borderRadius: 1,
      backgroundColor: theme.primaryAccentText
    },
    duration: {
      fontVariant: ["tabular-nums"]
    },
    activeText: {
      color: theme.primaryAccentText
    },
    footer: {
      textAlign: "center",
      marginTop: Spacing.md
    },
    flex: {
      flex: 1,
      gap: 2
    },
    pressed: {
      opacity: 0.7
    }
  });

export default PlaylistVariant;
