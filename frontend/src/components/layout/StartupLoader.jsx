import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import LpLoadingAnimation from "@/components/ui/LpLoadingAnimation";
import { Curve, Duration } from "@/constants/Motion";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// Das LP füllt nur etwa die Hälfte der Fläche: bei 256 px ist das Logo rund 135 px hoch
const LOGO_SIZE = Spacing.xl * 8;

/**
 * Vollbild-Loader für den App-Start (Root-Layout), solange Session-Check und Co. noch laufen.
 * - Erscheint erst nach Duration.loaderDelay: ist der Start schneller, sieht der Nutzer ihn gar nicht.
 * - `onShown` meldet, dass er sichtbar wird (dann darf der native Splash weg).
 * - Ist der Start fertig (`ready`), läuft das Zeichnen in normaler Geschwindigkeit zu Ende, dann blendet der Loader aus.
 *   Einmal sichtbar, steht er also mindestens bis zum Ende des Zeichnens (Duration.draw) und blockiert bis dahin Eingaben.
 */
const StartupLoader = memo(({ ready, onShown }) => {
  const MyTheme = useAppTheme();
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [done, setDone] = useState(false);
  const opacity = useSharedValue(1);
  // Timer für das Ende des Ausblendens: beim Unmount aufräumen
  const fadeTimer = useRef(null);

  useEffect(() => () => clearTimeout(fadeTimer.current), []);

  useEffect(() => {
    if (ready || visible) return undefined;
    const timer = setTimeout(() => {
      setVisible(true);
      onShown?.();
    }, Duration.loaderDelay);
    return () => clearTimeout(timer);
  }, [ready, visible, onShown]);

  // LP ist fertig gezeichnet: ausblenden (mit Bewegung reduzieren sofort weg)
  const handleFinished = useCallback(() => {
    if (reduceMotion) {
      setDone(true);
      return;
    }
    opacity.value = withTiming(0, { duration: Duration.normal, easing: Curve.standardWorklet });
    clearTimeout(fadeTimer.current);
    fadeTimer.current = setTimeout(() => setDone(true), Duration.normal);
  }, [reduceMotion, opacity]);

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  // Ready, bevor er sichtbar wurde: nie zeigen
  if (done || (ready && !visible)) return null;

  return (
    <Animated.View style={[styles.overlay, { backgroundColor: MyTheme.background }, fadeStyle]} pointerEvents="auto">
      {visible && <LpLoadingAnimation size={LOGO_SIZE} loading={!ready} onFinished={handleFinished} />}
    </Animated.View>
  );
});
StartupLoader.displayName = "StartupLoader";

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10000
  }
});

export default StartupLoader;
