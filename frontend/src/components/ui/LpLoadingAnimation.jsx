import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";
import Svg, { Defs, Image, Mask, Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { LP_LOGO_URI } from "@/components/ui/LpLogo";
import { Curve, Duration } from "@/constants/Motion";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// Mittellinie des LP-Logobands (viewBox 1024), in zwei Abschnitten: erst das L bis in den unteren Bogen
// des P, dann der Rest des P. Beide Abschnitte überlappen leicht, damit am Übergang keine Naht entsteht.
const RIBBON_PART_1 =
  "M 382 238 L 395 262 C 380 360 330 470 296 560 C 282 610 290 652 335 655 C 400 652 470 600 540 575 C 600 555 650 558 700 546 L 725 540";
const RIBBON_PART_2 =
  "M 620 558 L 700 546 C 745 534 748 470 740 420 C 735 335 690 295 640 295 C 570 295 527 340 527 420 L 522 600 C 520 680 508 730 495 772 L 493 800";
// Pfadlängen (berechnet, aufgerundet), Basis für die Strich-Animation.
const LENGTH_1 = 873;
const LENGTH_2 = 977;
const LENGTH_TOTAL = LENGTH_1 + LENGTH_2;
// Maskenbreiten: decken das Band des Logos (ca. 100 breit) samt Falten vollständig ab
const MASK_WIDTH_1 = 140;
const MASK_WIDTH_2 = 170;
// Der senkrechte Strich des P kreuzt das waagrechte Band. Ober- und unterhalb des Bands wird er im
// ersten Abschnitt ausgespart (Kanten aus dem Logo gemessen), damit er erst erscheint, wenn er gezeichnet wird.
const STEM_ABOVE_BAND =
  "M 462 430 L 582 430 L 582 513 L 574 513 L 566 515 L 558 515 L 550 517 L 542 518 L 534 520 L 526 522 L 518 525 L 510 527 L 502 530 L 494 533 L 486 536 L 478 539 L 470 543 L 462 546 Z";
const STEM_BELOW_BAND =
  "M 462 654 L 470 650 L 478 646 L 486 641 L 494 637 L 502 633 L 510 629 L 518 626 L 526 623 L 534 621 L 542 619 L 550 616 L 558 614 L 566 613 L 574 612 L 582 611 L 582 720 L 462 720 Z";
const VIEW_BOX = "0 0 1024 1024";
// Stärke des Pulses nach dem Zeichnen: nur Deckkraft (−15 %). Skalieren würde das maskierte SVG bei jedem Schritt
// neu rastern und zittern.
const PULSE_OPACITY_DROP = 0.15;

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * LP-Logo, das wie eine Luftschlange gezeichnet wird und danach leicht pulsiert.
 * `loading={false}` beendet den Loader: Das LP wird in normaler Geschwindigkeit zu Ende gezeichnet (nie schneller,
 * nie abgebrochen), ein laufender Puls klingt aus, danach folgt `onFinished`. So sieht der Nutzer immer das ganze LP.
 */
const LpLoadingAnimation = memo(({ size = 96, loading = true, onFinished }) => {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("common");
  const reduceMotion = useReducedMotion();

  // 0 = nur Hintergrund, 1 = Logo komplett gezeichnet
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  // 0 = Ruhe, 1 = Höhepunkt des Pulses (beginnt erst nach dem Zeichnen)
  const pulse = useSharedValue(0);
  // true, sobald die Zeichen-Animation selbst ihr Ende gemeldet hat (nicht geschätzt: der UI-Thread kann beim
  // App-Start später loslegen als JS)
  const [drawn, setDrawn] = useState(false);
  // Nummer des laufenden Zeichnens: Meldungen eines abgebrochenen oder neu gestarteten Durchgangs zählen nicht
  const drawRun = useRef(0);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  const markDrawn = useCallback((run) => {
    if (run === drawRun.current) setDrawn(true);
  }, []);

  // Einmal zeichnen (mit Bewegung reduzieren steht das Logo sofort fertig da)
  useEffect(() => {
    drawRun.current += 1;
    const run = drawRun.current;
    cancelAnimation(progress);
    cancelAnimation(pulse);
    pulse.value = 0;

    if (reduceMotion) {
      progress.value = 1;
      markDrawn(run);
      return undefined;
    }

    setDrawn(false);
    progress.value = 0;
    progress.value = withTiming(1, { duration: Duration.draw, easing: Curve.standardWorklet }, (finished) => {
      if (finished) scheduleOnRN(markDrawn, run);
    });

    return () => {
      cancelAnimation(progress);
      cancelAnimation(pulse);
    };
  }, [reduceMotion, progress, pulse, markDrawn]);

  // Fertig gezeichnet, Laden läuft noch: das Logo pulsiert leicht
  useEffect(() => {
    if (!drawn || !loading || reduceMotion) return undefined;

    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: Duration.pulse / 2, easing: Curve.standardWorklet }),
        withTiming(0, { duration: Duration.pulse / 2, easing: Curve.standardWorklet })
      ),
      -1
    );
    return () => cancelAnimation(pulse);
  }, [drawn, loading, reduceMotion, pulse]);

  // Laden vorbei und LP fertig gezeichnet: ein laufender Puls klingt aus, dann Bescheid geben
  useEffect(() => {
    if (loading || !drawn) return undefined;

    let active = true;
    const finish = () => {
      if (active) onFinishedRef.current?.();
    };

    if (reduceMotion || pulse.value === 0) {
      finish();
    } else {
      pulse.value = withTiming(0, { duration: Duration.short, easing: Curve.standardWorklet }, (finished) => {
        if (finished) scheduleOnRN(finish);
      });
    }
    return () => {
      active = false;
    };
  }, [loading, drawn, reduceMotion, pulse]);

  // Gesamtfortschritt auf die beiden Abschnitte verteilt (konstante Zeichengeschwindigkeit)
  const animatedProps1 = useAnimatedProps(() => {
    const part = Math.min(1, Math.max(0, (progress.value * LENGTH_TOTAL) / LENGTH_1));
    return { strokeDashoffset: LENGTH_1 * (1 - part) };
  });
  const animatedProps2 = useAnimatedProps(() => {
    const part = Math.min(1, Math.max(0, (progress.value * LENGTH_TOTAL - LENGTH_1) / LENGTH_2));
    return { strokeDashoffset: LENGTH_2 * (1 - part) };
  });
  const pulseStyle = useAnimatedStyle(() => ({ opacity: 1 - PULSE_OPACITY_DROP * pulse.value }));

  return (
    <View style={styles.container} accessible accessibilityRole="progressbar" accessibilityLabel={t("Loading")}>
      <Animated.View style={pulseStyle}>
        <Svg width={size} height={size} viewBox={VIEW_BOX}>
          <Defs>
            {/* Die Masken zeichnen das Band: so erscheint das echte Logo samt Schatten und Tiefe.
                Helle Textfarbe = sichtbar, Schattenfarbe (schwarz) = ausgespart. */}
            <Mask id="lpRibbonMask1" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
              <AnimatedPath
                d={RIBBON_PART_1}
                fill="none"
                stroke={MyTheme.text}
                strokeWidth={MASK_WIDTH_1}
                strokeDasharray={[LENGTH_1, LENGTH_1]}
                animatedProps={animatedProps1}
              />
              <Path d={STEM_ABOVE_BAND} fill={MyTheme.shadow} />
              <Path d={STEM_BELOW_BAND} fill={MyTheme.shadow} />
            </Mask>
            <Mask id="lpRibbonMask2" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
              <AnimatedPath
                d={RIBBON_PART_2}
                fill="none"
                stroke={MyTheme.text}
                strokeWidth={MASK_WIDTH_2}
                strokeDasharray={[LENGTH_2, LENGTH_2]}
                animatedProps={animatedProps2}
              />
            </Mask>
          </Defs>
          <Image href={{ uri: LP_LOGO_URI }} width="1024" height="1024" mask="url(#lpRibbonMask1)" />
          <Image href={{ uri: LP_LOGO_URI }} width="1024" height="1024" mask="url(#lpRibbonMask2)" />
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
