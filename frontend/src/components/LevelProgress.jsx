import React, { memo, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, StyleSheet, View } from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";

import AppSkeleton from "@/components/ui/AppSkeleton";
import AppText from "@/components/ui/AppText";
import { Curve, Duration } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { addOpacity } from "@/utils/colorHelpers";

const LevelProgress = memo(({ currentXp = 0, maxXp = 1000, isLoading = false, style }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("profile");
  const [animatedWidth] = useState(() => new Animated.Value(0));
  const reduceMotion = useReducedMotion();

  const safeMaxXp = maxXp > 0 ? maxXp : 1;
  const targetPercentage = Math.min((currentXp / safeMaxXp) * 100, 100);

  const widthInterpolation = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"]
  });

  useFocusEffect(
    useCallback(() => {
      if (isLoading) {
        animatedWidth.setValue(0);
        return;
      }

      // Mit "Bewegung reduzieren" steht der Balken sofort auf dem Zielwert
      if (reduceMotion) {
        animatedWidth.setValue(targetPercentage);
        return;
      }

      animatedWidth.setValue(0);
      const animation = Animated.timing(animatedWidth, {
        toValue: targetPercentage,
        duration: Duration.progress,
        easing: Curve.standard,
        useNativeDriver: false
      });

      const timer = setTimeout(() => {
        animation.start();
      }, 150);

      return () => {
        animation.stop();
        clearTimeout(timer);
      };
    }, [targetPercentage, animatedWidth, isLoading, reduceMotion])
  );

  return (
    <View style={[styles.xpContainer, style]}>
      <View style={styles.xpHeader}>
        <AppText bold type="caption">
          {t("XP PROGRESS")}
        </AppText>
        {isLoading ? (
          <AppSkeleton width={60} height={12} />
        ) : (
          <AppText bold type="caption" style={styles.text}>
            {currentXp} / {maxXp}
          </AppText>
        )}
      </View>

      <View style={styles.progressBarBg}>
        {isLoading ? (
          <AppSkeleton height={8} />
        ) : (
          <Animated.View style={[styles.progressBarFillContainer, { width: widthInterpolation }]}>
            <LinearGradient
              colors={[MyTheme.accent, addOpacity(MyTheme.accent, 0.75)]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}
      </View>
    </View>
  );
});
LevelProgress.displayName = "LevelProgress";

const getStyles = (theme) =>
  StyleSheet.create({
    xpContainer: {
      width: "100%"
    },
    xpHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: Spacing.sm
    },
    progressBarBg: {
      height: 8,
      backgroundColor: theme.surfaceRaised,
      borderWidth: 1,
      borderRadius: Radius.full,
      overflow: "hidden",
      borderColor: theme.surfaceRaised
    },
    progressBarFillContainer: {
      height: "100%",
      borderRadius: Radius.full,
      overflow: "hidden"
    },
    text: {
      color: theme.text
    }
  });

export default LevelProgress;
