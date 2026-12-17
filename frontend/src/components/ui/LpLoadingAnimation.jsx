import React, { memo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { Curve, Duration } from "@/constants/Motion";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// Mittellinie des LP-Logobands (viewBox 1024): erst das L, ohne Absetzen weiter ins P.
const RIBBON_PATH =
  "M 405 262 C 370 380 300 500 275 575 C 255 650 330 690 400 660 C 470 630 530 570 620 555 C 700 545 760 500 750 400 C 745 320 690 285 640 290 C 560 300 525 360 525 450 L 520 600 C 520 680 505 730 490 775";
// Länge des Pfads (berechnet, leicht aufgerundet), Basis für die Strich-Animation.
const RIBBON_LENGTH = 1735;
const STROKE_WIDTH = 90;
const VIEW_BOX = "0 0 1024 1024";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const LpLoadingAnimation = memo(({ size = 96 }) => {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("common");
  const reduceMotion = useReducedMotion();

  // 0 = nur Hintergrund, 1 = Logo komplett gezeichnet
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(progress);
      cancelAnimation(opacity);
      progress.value = 1;
      opacity.value = 1;
      return undefined;
    }

    progress.value = 0;
    opacity.value = 1;
    // Zeichnen, Logo stehen lassen, ausblenden, von vorn
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: Duration.draw, easing: Curve.standard }),
        withDelay(Duration.drawHold + Duration.normal, withTiming(0, { duration: 0 }))
      ),
      -1
    );
    opacity.value = withRepeat(
      withSequence(
        withDelay(Duration.draw + Duration.drawHold, withTiming(0, { duration: Duration.normal })),
        withTiming(1, { duration: 0 })
      ),
      -1
    );

    return () => {
      cancelAnimation(progress);
      cancelAnimation(opacity);
    };
  }, [reduceMotion, progress, opacity]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: RIBBON_LENGTH * (1 - progress.value),
    strokeOpacity: opacity.value
  }));

  return (
    <View style={styles.container} accessible accessibilityRole="progressbar" accessibilityLabel={t("Loading")}>
      <Svg width={size} height={size} viewBox={VIEW_BOX}>
        <Defs>
          <LinearGradient id="lpRibbon" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={MyTheme.success} />
            <Stop offset="1" stopColor={MyTheme.accent} />
          </LinearGradient>
        </Defs>
        <AnimatedPath
          d={RIBBON_PATH}
          fill="none"
          stroke="url(#lpRibbon)"
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={[RIBBON_LENGTH, RIBBON_LENGTH]}
          animatedProps={animatedProps}
        />
      </Svg>
    </View>
  );
});
LpLoadingAnimation.displayName = "LpLoadingAnimation";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  }
});

export default LpLoadingAnimation;
