import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LayoutAnimation, Platform, Pressable, StyleSheet, UIManager, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone, primaryCategory, sortByCategory } from "../catalogHelpers";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const CARD_HEIGHT = 210;
const PEEK = 62;

// 18 · Wallet: Tasks als gestapelte Karten wie in einer Wallet-App; nur die Kopfzeile schaut heraus.
// Antippen zieht eine Karte ganz heraus und zeigt Beschreibung und Aktionen.
const WalletVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, instaTrack, isTracked } = catalog;
  const ordered = useMemo(() => sortByCategory(tasks), [tasks]);
  const [openId, setOpenId] = useState(null);

  const toggle = (id) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenId((prev) => (prev === id ? null : id));
  };

  const stack = (
    <View style={styles.stack}>
      {ordered.map((task, index) => {
        const tone = categoryTone(primaryCategory(task));
        const isOpen = task.id === openId;
        const previousOpen = ordered[index - 1]?.id === openId;
        const ink = MyTheme.background;
        const tracked = isTracked(task);
        return (
          <Pressable
            key={task.id}
            onPress={() => toggle(task.id)}
            accessibilityRole="button"
            accessibilityState={{ expanded: isOpen }}
            style={[
              styles.card,
              { backgroundColor: tone, zIndex: index },
              index > 0 && !previousOpen && { marginTop: PEEK - CARD_HEIGHT },
              index > 0 && previousOpen && { marginTop: Spacing.md }
            ]}
          >
            <View style={styles.sheen} />
            <View style={styles.cardHead}>
              <Icon name={task.icon} size={22} color={ink} />
              <AppText bold numberOfLines={1} style={[styles.title, { color: ink }]}>
                {t(task.title)}
              </AppText>
              <AppText bold style={[styles.lp, { color: ink }]}>
                {task.lifepoints} LP
              </AppText>
            </View>
            <AppText type="caption" bold style={[styles.kicker, { color: addOpacity(ink, 0.65) }]}>
              {t(`categories.${primaryCategory(task)}`, primaryCategory(task))}
            </AppText>
            <AppText numberOfLines={3} style={[styles.description, { color: ink }]}>
              {t(task.description)}
            </AppText>
            {isOpen && (
              <View style={styles.actions}>
                <Pressable
                  onPress={() => openTask(task)}
                  style={[styles.action, { borderColor: addOpacity(ink, 0.4) }]}
                  accessibilityRole="button"
                >
                  <AppText bold style={{ color: ink }}>
                    {t("catalogVariants.details")}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => track(task)}
                  disabled={tracked}
                  style={[styles.action, { borderColor: addOpacity(ink, 0.4) }]}
                  accessibilityRole="button"
                >
                  <AppText bold style={{ color: ink }}>
                    {tracked ? t("catalogVariants.inToday") : t("catalogVariants.addToToday")}
                  </AppText>
                </Pressable>
                <Pressable
                  onPress={() => instaTrack(task)}
                  style={[styles.action, styles.actionSolid, { backgroundColor: ink }]}
                  accessibilityRole="button"
                >
                  <AppText bold style={{ color: tone }}>
                    {t("catalogVariants.doneNow")}
                  </AppText>
                </Pressable>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "wallet" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => stack}
    />
  );
};

const getStyles = () =>
  StyleSheet.create({
    stack: {
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.lg
    },
    card: {
      height: CARD_HEIGHT,
      borderRadius: Spacing.borderRadius.lg,
      padding: Spacing.md,
      gap: Spacing.xs,
      overflow: "hidden",
      boxShadow: "0px -4px 14px rgba(0, 0, 0, 0.35)"
    },
    sheen: {
      position: "absolute",
      top: -80,
      right: -40,
      width: 200,
      height: 200,
      borderRadius: 100,
      backgroundColor: "rgba(255, 255, 255, 0.14)"
    },
    cardHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      height: PEEK - Spacing.md * 2 + 8
    },
    title: {
      flex: 1,
      fontSize: 17
    },
    lp: {
      fontVariant: ["tabular-nums"]
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.2,
      marginTop: Spacing.xs
    },
    description: {
      lineHeight: 21
    },
    actions: {
      flexDirection: "row",
      gap: Spacing.sm,
      marginTop: "auto"
    },
    action: {
      flex: 1,
      alignItems: "center",
      paddingVertical: Spacing.sm,
      borderRadius: Spacing.borderRadius.full,
      borderWidth: 1
    },
    actionSolid: {
      borderWidth: 0
    }
  });

export default WalletVariant;
