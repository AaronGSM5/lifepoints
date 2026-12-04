import React, { useMemo, useState } from "react";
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

import { buildDoors, categoryTone, primaryCategory } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// 25 · Türchen: 24 Türen pro Monat, jeden Tag geht eine weitere auf. Vergangene Türen stehen offen,
// die heutige glänzt gold und will geöffnet werden, spätere bleiben zu.
const DoorsVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, instaTrack, isTracked, completionCount } = catalog;
  const doors = useMemo(() => buildDoors(tasks, new Date()), [tasks]);
  const [openedToday, setOpenedToday] = useState(false);
  const [lockedTap, setLockedTap] = useState(null);
  const todayDoor = doors.find((door) => door.state === "today");
  const revealed = openedToday ? todayDoor : null;

  const handlePress = (door) => {
    if (door.state === "locked") {
      triggerHaptic("warning");
      setLockedTap(door.number);
      return;
    }
    if (door.state === "today" && !openedToday) {
      triggerHaptic("success");
      setOpenedToday(true);
      return;
    }
    openTask(door.task);
  };

  const body = (
    <View style={styles.wrapper}>
      <View style={styles.headline}>
        <Icon name="giftCat" size={22} color={MyTheme.gold} />
        <AppText type="title" style={styles.flex}>
          {todayDoor
            ? t("catalogVariants.doorsToday", { number: todayDoor.number })
            : t("catalogVariants.doorsAllOpen")}
        </AppText>
      </View>

      <View style={styles.grid}>
        {doors.map((door) => {
          const tone = categoryTone(primaryCategory(door.task));
          const isOpen = door.state === "past" || (door.state === "today" && openedToday);
          const done = completionCount(door.task) > 0;
          return (
            <Pressable
              key={door.number}
              onPress={() => handlePress(door)}
              accessibilityRole="button"
              accessibilityLabel={
                isOpen ? t(door.task.title) : t("catalogVariants.doorsDoor", { number: door.number })
              }
              style={({ pressed }) => [
                styles.door,
                isOpen && { backgroundColor: addOpacity(tone, 0.14), borderColor: addOpacity(tone, 0.5) },
                door.state === "today" && !openedToday && styles.doorToday,
                door.state === "locked" && styles.doorLocked,
                lockedTap === door.number && styles.doorShake,
                pressed && styles.pressed
              ]}
            >
              {isOpen ? (
                <>
                  <Icon name={done ? "checkmarkCircle" : door.task.icon} size={20} color={tone} outline={!done} />
                  <AppText type="caption" bold numberOfLines={2} style={styles.doorTitle}>
                    {t(door.task.title)}
                  </AppText>
                </>
              ) : (
                <>
                  <AppText
                    type="h2"
                    style={door.state === "today" ? { color: MyTheme.gold } : styles.doorNumber}
                  >
                    {door.number}
                  </AppText>
                  {door.state === "locked" && <Icon name="lock" size={12} color={MyTheme.muted} />}
                </>
              )}
              <View style={styles.knob} />
            </Pressable>
          );
        })}
      </View>

      {lockedTap && (
        <AppText type="caption" style={styles.center}>
          {t("catalogVariants.doorsLocked", { number: lockedTap })}
        </AppText>
      )}

      {revealed && (
        <View style={styles.reveal}>
          <TaskGlyph
            icon={revealed.task.icon}
            tone={categoryTone(primaryCategory(revealed.task))}
            size={64}
            round
            filled
          />
          <AppText type="h2" style={styles.center}>
            {t(revealed.task.title)}
          </AppText>
          <AppText type="caption" style={styles.center}>
            {t(revealed.task.description)}
          </AppText>
          <View style={styles.actions}>
            <LpPoints points={revealed.task.lifepoints} size="small" />
            <TrackToggle tracked={isTracked(revealed.task)} onPress={() => track(revealed.task)} size={40} />
            <AppButton size="sm" title={t("catalogVariants.doneNow")} onPress={() => instaTrack(revealed.task)} />
          </View>
        </View>
      )}
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "doors" }]}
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
    headline: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      rowGap: Spacing.sm
    },
    door: {
      width: "23.5%",
      aspectRatio: 0.85,
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      padding: Spacing.xs,
      borderRadius: Spacing.borderRadius.sm,
      borderWidth: 1,
      borderColor: addOpacity(theme.secondaryAccent, 0.35),
      backgroundColor: addOpacity(theme.secondaryAccent, 0.08)
    },
    doorToday: {
      borderColor: theme.gold,
      borderWidth: 2,
      backgroundColor: addOpacity(theme.gold, 0.12),
      boxShadow: "0px 0px 14px rgba(255, 215, 0, 0.35)"
    },
    doorLocked: {
      opacity: 0.55
    },
    doorShake: {
      transform: [{ rotate: "-3deg" }]
    },
    doorNumber: {
      color: theme.text
    },
    doorTitle: {
      color: theme.text,
      textAlign: "center",
      fontSize: 10,
      lineHeight: 13
    },
    knob: {
      position: "absolute",
      right: 6,
      top: "50%",
      width: 4,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.muted
    },
    reveal: {
      alignItems: "center",
      gap: Spacing.sm,
      padding: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      borderColor: addOpacity(theme.gold, 0.5),
      backgroundColor: addOpacity(theme.gold, 0.06)
    },
    actions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      marginTop: Spacing.sm
    },
    center: {
      textAlign: "center"
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.75
    }
  });

export default DoorsVariant;
