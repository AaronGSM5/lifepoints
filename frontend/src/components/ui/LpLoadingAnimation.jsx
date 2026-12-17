import React, { memo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";
import Svg, { Defs, Image, Mask, Path } from "react-native-svg";

import { LP_LOGO_URI } from "@/components/ui/LpLogo";
import { Curve, Duration } from "@/constants/Motion";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// Mittellinie des LP-Logobands (viewBox 1024): erst das L, ohne Absetzen weiter ins P.
const RIBBON_PATH =
  "M 382 238 L 395 262 C 380 360 330 470 296 560 C 282 610 290 652 335 655 C 400 652 470 600 540 575 C 600 555 650 558 700 546 C 745 534 748 470 740 420 C 735 335 690 295 640 295 C 570 295 527 340 527 420 L 522 600 C 520 680 508 730 495 772 L 493 800";
// Länge des Pfads (berechnet, leicht aufgerundet), Basis für die Strich-Animation.
const RIBBON_LENGTH = 1745;
// Maskenbreite: deckt das Band des Logos (ca. 100 breit) vollständig ab
const MASK_WIDTH = 120;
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
    strokeDashoffset: RIBBON_LENGTH * (1 - progress.value)
  }));
  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={styles.container} accessible accessibilityRole="progressbar" accessibilityLabel={t("Loading")}>
      <Animated.View style={fadeStyle}>
        <Svg width={size} height={size} viewBox={VIEW_BOX}>
          <Defs>
            {/* Das Band zeichnet die Maske (helle Textfarbe = sichtbar): so erscheint das echte Logo samt Schatten und Tiefe */}
            <Mask id="lpRibbonMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
              <AnimatedPath
                d={RIBBON_PATH}
                fill="none"
                stroke={MyTheme.text}
                strokeWidth={MASK_WIDTH}
                strokeDasharray={[RIBBON_LENGTH, RIBBON_LENGTH]}
                animatedProps={animatedProps}
              />
            </Mask>
          </Defs>
          <Image href={{ uri: LP_LOGO_URI }} width="1024" height="1024" mask="url(#lpRibbonMask)" />
        </Svg>
      </Animated.View>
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
