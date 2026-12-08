import { memo, useEffect } from "react";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from "react-native-reanimated";

import { Duration, Pulse } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

// Platzhalter während des Ladens: Fläche in surfaceRaised, deren Deckkraft pulsiert (ein Zyklus = Duration.pulse).
// Läuft auf dem UI-Thread (Reanimated). Mit "Bewegung reduzieren" bleibt die Fläche ruhig stehen.
const AppSkeleton = memo(({ width = "100%", height, radius = Radius.sm, style }) => {
  const MyTheme = useAppTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(opacity);
      opacity.value = 1;
      return undefined;
    }
    // Hin und zurück (reverse) ergibt einen vollen Puls pro Duration.pulse
    opacity.value = withRepeat(withTiming(Pulse.dimOpacity, { duration: Duration.pulse / 2 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius === "round" ? Radius.full : radius,
          backgroundColor: MyTheme.surfaceRaised
        },
        pulseStyle,
        style
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
});
AppSkeleton.displayName = "AppSkeleton";

export default AppSkeleton;
