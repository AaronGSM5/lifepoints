import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, PanResponder, Platform, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppBadge from "@/components/ui/AppBadge";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import EmptyView from "@/components/ui/EmptyView";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import { categoryTone, primaryCategory, shuffleForDay } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";

const SWIPE_THRESHOLD = 90;
const useNative = Platform.OS !== "web";

// 04 · Entdecken: ein Task nach dem anderen als großer Karten-Stapel.
// Nach links wischen = überspringen, nach rechts = in „Today“ legen.
const DeckVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, instaTrack, isTracked } = catalog;
  const deck = useMemo(() => shuffleForDay(tasks), [tasks]);
  const [index, setIndex] = useState(0);
  const [pan] = useState(() => new Animated.Value(0));

  const current = deck[index];
  const next = deck[index + 1];

  const advance = useCallback(
    (direction) => {
      Animated.timing(pan, { toValue: direction * 500, duration: 180, useNativeDriver: useNative }).start(() => {
        pan.setValue(0);
        setIndex((i) => i + 1);
      });
    },
    [pan]
  );

  const skip = useCallback(() => {
    triggerHaptic();
    advance(-1);
  }, [advance]);

  const keep = useCallback(() => {
    if (current) track(current);
    advance(1);
  }, [advance, current, track]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => pan.setValue(g.dx),
        onPanResponderTerminationRequest: () => false,
        onPanResponderRelease: (_, g) => {
          if (g.dx > SWIPE_THRESHOLD) keep();
          else if (g.dx < -SWIPE_THRESHOLD) skip();
          else Animated.spring(pan, { toValue: 0, useNativeDriver: useNative }).start();
        }
      }),
    [pan, keep, skip]
  );

  const rotate = pan.interpolate({ inputRange: [-300, 0, 300], outputRange: ["-12deg", "0deg", "12deg"] });
  const keepOpacity = pan.interpolate({ inputRange: [0, SWIPE_THRESHOLD], outputRange: [0, 1], extrapolate: "clamp" });
  const skipOpacity = pan.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: "clamp"
  });

  const renderCard = (task, isTop) => {
    const category = primaryCategory(task);
    const tone = categoryTone(category);
    return (
      <View style={[styles.card, { borderColor: addOpacity(tone, 0.45) }]}>
        <View style={[styles.cardGlow, { backgroundColor: addOpacity(tone, 0.14) }]} />
        <View style={styles.cardHead}>
          <AppText type="caption" bold style={[styles.kicker, { color: tone }]}>
            {t(`categories.${category}`, category)}
          </AppText>
          <AppText type="caption">
            {index + (isTop ? 1 : 2)} / {deck.length}
          </AppText>
        </View>
        <TaskGlyph icon={task.icon} tone={tone} size={104} round style={styles.glyph} />
        <AppText type="h2" style={styles.center}>
          {t(task.title)}
        </AppText>
        <AppText style={[styles.center, styles.description]}>{t(task.description)}</AppText>
        <View style={styles.meta}>
          <LpPoints points={task.lifepoints} size="medium" />
          {task.inputUnit && <AppBadge label={t("catalogVariants.counts", { unit: t(task.inputUnit) })} />}
          {isTracked(task) && <AppBadge label={t("catalogVariants.inToday")} variant="outline" />}
        </View>
        {isTop && (
          <>
            <Animated.View style={[styles.stamp, styles.stampKeep, { opacity: keepOpacity }]}>
              <AppText bold style={{ color: MyTheme.primaryAccentText }}>
                {t("catalogVariants.addToToday")}
              </AppText>
            </Animated.View>
            <Animated.View style={[styles.stamp, styles.stampSkip, { opacity: skipOpacity }]}>
              <AppText bold style={{ color: MyTheme.warning }}>
                {t("catalogVariants.skip")}
              </AppText>
            </Animated.View>
          </>
        )}
      </View>
    );
  };

  const body = current ? (
    <View style={styles.wrapper}>
      <View style={styles.stack}>
        {next && <View style={styles.behind}>{renderCard(next, false)}</View>}
        <Animated.View {...panResponder.panHandlers} style={{ transform: [{ translateX: pan }, { rotate }] }}>
          {renderCard(current, true)}
        </Animated.View>
      </View>
      <View style={styles.actions}>
        <AppButton
          variant="outline"
          title={t("catalogVariants.skip")}
          icon={<Icon name="close" size={18} />}
          onPress={skip}
          style={styles.flex}
        />
        <AppButton
          title={t("catalogVariants.addToToday")}
          icon={<Icon name="add" size={18} color={MyTheme.background} />}
          onPress={keep}
          style={styles.flex}
        />
      </View>
      <View style={styles.secondary}>
        <AppButton variant="ghost" size="sm" title={t("catalogVariants.details")} onPress={() => openTask(current)} />
        <AppButton variant="ghost" size="sm" title={t("catalogVariants.doneNow")} onPress={() => instaTrack(current)} />
      </View>
      <AppText type="caption" style={styles.center}>
        {t("catalogVariants.deckHint")}
      </AppText>
    </View>
  ) : (
    <View style={styles.wrapper}>
      <EmptyView
        icon="checkmarkCircle"
        iconColor={MyTheme.primaryAccent}
        title={t("catalogVariants.deckDoneTitle")}
        description={t("catalogVariants.deckDoneDescription")}
        actionTitle={t("catalogVariants.deckRestart")}
        onAction={() => setIndex(0)}
      />
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "deck" }]}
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
    stack: {
      paddingTop: Spacing.sm
    },
    behind: {
      ...StyleSheet.absoluteFillObject,
      top: Spacing.sm,
      transform: [{ scale: 0.94 }, { translateY: -14 }],
      opacity: 0.5
    },
    card: {
      minHeight: 420,
      borderRadius: Spacing.borderRadius.lg + 4,
      borderWidth: 1,
      padding: Spacing.lg,
      alignItems: "center",
      gap: Spacing.md,
      backgroundColor: theme.primary,
      overflow: "hidden",
      boxShadow: "0px 10px 24px rgba(0, 0, 0, 0.35)"
    },
    cardGlow: {
      position: "absolute",
      top: -120,
      left: -60,
      right: -60,
      height: 300,
      borderRadius: 300
    },
    cardHead: {
      alignSelf: "stretch",
      flexDirection: "row",
      justifyContent: "space-between"
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.2
    },
    glyph: {
      marginVertical: Spacing.md
    },
    center: {
      textAlign: "center"
    },
    description: {
      color: theme.muted
    },
    meta: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
      marginTop: "auto"
    },
    stamp: {
      position: "absolute",
      top: Spacing.xl + Spacing.md,
      paddingVertical: Spacing.xs,
      paddingHorizontal: Spacing.md,
      borderRadius: Spacing.borderRadius.sm,
      borderWidth: 2
    },
    stampKeep: {
      left: Spacing.lg,
      borderColor: theme.primaryAccent,
      transform: [{ rotate: "-10deg" }]
    },
    stampSkip: {
      right: Spacing.lg,
      borderColor: theme.warning,
      transform: [{ rotate: "10deg" }]
    },
    actions: {
      flexDirection: "row",
      gap: Spacing.md
    },
    secondary: {
      flexDirection: "row",
      justifyContent: "center",
      gap: Spacing.md
    },
    flex: {
      flex: 1
    }
  });

export default DeckVariant;
