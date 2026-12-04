import React, { memo, useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import { categoryTone, chunk, primaryCategory, sortByCategory, taskMinutes } from "../catalogHelpers";
import TrackToggle from "../TrackToggle";

// Eine Karte, die sich beim Antippen umdreht: vorn Icon und Titel, hinten Beschreibung und Aktionen
const FlipCard = memo(({ task, tracked, onTrack, onOpen, styles, theme }) => {
  const { t } = useTranslation("tasks");
  const [back, setBack] = useState(false);
  const squash = useRef(new Animated.Value(1)).current;
  const tone = categoryTone(primaryCategory(task));

  const flip = useCallback(() => {
    triggerHaptic();
    Animated.timing(squash, { toValue: 0, duration: 110, useNativeDriver: true }).start(() => {
      setBack((value) => !value);
      Animated.timing(squash, { toValue: 1, duration: 140, useNativeDriver: true }).start();
    });
  }, [squash]);

  return (
    <Animated.View style={[styles.cardWrap, { transform: [{ scaleX: squash }] }]}>
      <Pressable
        onPress={flip}
        accessibilityRole="button"
        accessibilityLabel={t(task.title)}
        accessibilityHint={t("catalogVariants.flipHint")}
        style={[
          styles.card,
          back
            ? { backgroundColor: addOpacity(theme.primary, 0.95), borderColor: addOpacity(tone, 0.6) }
            : { backgroundColor: addOpacity(tone, 0.16), borderColor: addOpacity(tone, 0.4) }
        ]}
      >
        {back ? (
          <>
            <AppText type="caption" numberOfLines={4} style={styles.backText}>
              {t(task.description)}
            </AppText>
            <View style={styles.backMeta}>
              <AppText type="caption" bold style={{ color: tone }}>
                {task.lifepoints} LP
              </AppText>
              <AppText type="caption">{t("catalogVariants.minutes", { count: taskMinutes(task) })}</AppText>
            </View>
            <View style={styles.backActions}>
              <Pressable
                onPress={onOpen}
                accessibilityRole="button"
                accessibilityLabel={t("catalogVariants.details")}
                hitSlop={8}
                style={styles.info}
              >
                <Icon name="infoCircle" size={18} color={theme.text} />
              </Pressable>
              <TrackToggle tracked={tracked} onPress={onTrack} size={32} />
            </View>
          </>
        ) : (
          <>
            <View style={[styles.corner, { borderColor: addOpacity(tone, 0.6) }]}>
              <AppText type="caption" bold style={{ color: tone }}>
                {task.lifepoints}
              </AppText>
            </View>
            <Icon name={task.icon} size={44} color={tone} />
            <AppText bold numberOfLines={2} style={styles.frontTitle}>
              {t(task.title)}
            </AppText>
            {tracked && <Icon name="checkmarkCircle" size={18} color={theme.primaryAccentText} outline={false} />}
          </>
        )}
      </Pressable>
    </Animated.View>
  );
});
FlipCard.displayName = "FlipCard";

// 26 · Flip-Karten: ein Raster aus Spielkarten. Vorn nur Icon, Titel und LP, Antippen dreht die Karte um
// und zeigt Beschreibung, Dauer und die Aktionen. Wenig Text, bis man neugierig wird.
const FlipVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked } = catalog;
  const rows = useMemo(
    () => chunk(sortByCategory(tasks), 2).map((items, index) => ({ id: `row_${index}`, items })),
    [tasks]
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={rows}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <>
          {header}
          <AppText type="caption" style={styles.hint}>
            {t("catalogVariants.flipHint")}
          </AppText>
        </>
      }
      contentContainerStyle={styles.content}
      renderItem={({ item }) => (
        <View style={styles.row}>
          {item.items.map((task) => (
            <FlipCard
              key={task.id}
              task={task}
              tracked={isTracked(task)}
              onTrack={() => track(task)}
              onOpen={() => openTask(task)}
              styles={styles}
              theme={MyTheme}
            />
          ))}
          {item.items.length === 1 && <View style={styles.cardWrap} />}
        </View>
      )}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md
    },
    hint: {
      marginBottom: Spacing.xs
    },
    row: {
      flexDirection: "row",
      gap: Spacing.md
    },
    cardWrap: {
      flex: 1
    },
    card: {
      aspectRatio: 0.72,
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1
    },
    corner: {
      position: "absolute",
      top: Spacing.sm,
      left: Spacing.sm,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: Spacing.borderRadius.sm,
      borderWidth: 1
    },
    frontTitle: {
      textAlign: "center"
    },
    backText: {
      color: theme.text,
      textAlign: "center"
    },
    backMeta: {
      flexDirection: "row",
      gap: Spacing.sm
    },
    backActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md
    },
    info: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.glas
    }
  });

export default FlipVariant;
