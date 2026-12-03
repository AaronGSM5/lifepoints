import { memo, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useToolbarPadding } from "@/hooks/useToolbarPadding";
import useStore from "@/store/useStore";

// Platzhaltername aus dem Profile-Slice, solange GET /me noch keinen echten Namen geliefert hat
const PLACEHOLDER_NAME = "New User";

export const GREETING_LINE_KEYS = ["greeting_line_1", "greeting_line_2", "greeting_line_3", "greeting_line_4"];

export const getFirstName = (name) => {
  const trimmed = name?.trim();
  if (!trimmed || trimmed === PLACEHOLDER_NAME) return null;
  return trimmed.split(/\s+/)[0];
};

/**
 * Begrüßung am Anfang des Home-Feeds: nimmt etwa drei Viertel der Bildschirmhöhe ein,
 * sodass das erste FeedItem unten bereits angeschnitten sichtbar ist.
 * Scrollt als Listen-Header mit dem Feed weg.
 */
const HomeGreeting = memo(() => {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("home");
  const { height } = useWindowDimensions();
  const toolbarHeight = useToolbarPadding();
  const reduceMotion = useReducedMotion();
  const name = useStore((state) => state.profile?.name);
  const firstName = getFirstName(name);

  // Pro Mount eine Motivationszeile, damit sie während der Sitzung stabil bleibt
  const lineKey = useMemo(() => GREETING_LINE_KEYS[Math.floor(Math.random() * GREETING_LINE_KEYS.length)], []);

  const fade = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      fade.setValue(1);
      bounce.setValue(0);
      return undefined;
    }

    Animated.timing(fade, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        }),
        Animated.timing(bounce, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true
        })
      ])
    );
    loop.start();

    return () => loop.stop();
  }, [reduceMotion, fade, bounce]);

  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, 6] });
  const minHeight = Math.max(height * 0.4 - toolbarHeight, 200);

  return (
    <Animated.View style={[styles.container, { minHeight, opacity: fade }]} testID="home-greeting">
      <View style={styles.textGroup}>
        <AppText type="h1">
          {firstName ? t("Hello, {{name}}", { name: firstName }) : t("Hello!")}
        </AppText>
        <AppText style={[styles.line, { color: MyTheme.muted }]}>{t(lineKey)}</AppText>
      </View>

      <Animated.View
        style={[styles.hint, { transform: [{ translateY }] }]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Icon name="down" size={28} color={MyTheme.primaryAccent} />
      </Animated.View>
    </Animated.View>
  );
});
HomeGreeting.displayName = "HomeGreeting";

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.lg,
    gap: Spacing.lg
  },
  textGroup: {
    flex: 1,
    justifyContent: "center",
    gap: Spacing.sm
  },
  line: {
    maxWidth: 320
  },
  hint: {
    alignSelf: "center"
  }
});

export default HomeGreeting;
