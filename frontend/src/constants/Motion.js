import { Easing } from "react-native";
import { Easing as ReanimatedEasing } from "react-native-reanimated";

// Animationsdauern in ms.
export const Duration = {
  instant: 100, // Herz einblenden
  fast: 150, // Navbar-Pop
  short: 200, // Herz ausblenden
  medium: 250, // Sheet schließen
  normal: 300, // Fades, Flip, Passwortregeln
  slow: 350, // LP-Reward-Flug
  hold: 400, // Haltezeit des Doppeltipp-Herzens
  rewardDelay: 800, // Pause vor dem LP-Reward-Flug
  pulse: 1500, // Skeleton-Puls
  progress: 1800, // Füllung des Level-Balkens
  draw: 1800, // Ladeanimation: LP-Band zeichnen
  loaderDelay: 300 // Start-Loader: Einblenden erst nach dieser Zeit (schnelle Starts zeigen keinen Loader)
};

// Easing-Kurven für Animated.timing.
export const Curve = {
  standard: Easing.bezier(0.4, 0, 0.2, 1), // Level-Balken
  anticipate: Easing.in(Easing.back(1)), // LP-Reward-Flug
  // Gleiche Kurve wie `standard`, aber für Reanimated (withTiming): dort ist nur dessen eigenes Easing erlaubt
  standardWorklet: ReanimatedEasing.bezier(0.4, 0, 0.2, 1) // LP-Ladeanimation, Start-Loader
};

// Federwerte für Animated.spring.
export const Spring = {
  pressIn: { speed: 500, bounciness: 10 }, // AppButton drücken
  pressOut: { speed: 20, bounciness: 10 }, // AppButton loslassen
  sheet: { tension: 65, friction: 11 }, // Bottom Sheet
  segment: { speed: 12, bounciness: 4 }, // Segment-Indikator (NavigationRow)
  reward: { friction: 4, tension: 50 }, // LP-Reward stapeln
  pop: { friction: 3 } // Doppeltipp-Herz
};

// Rückmeldung beim Drücken.
export const Press = {
  opacity: 0.7, // Zeilen, Links, Icons (AppPressable)
  scaleButton: 0.95, // AppButton
  scaleCard: 0.98, // BaseCard
  cardOpacity: 0.8, // BaseCard
  disabledOpacity: 0.4, // AppIconButton
  disabledButtonOpacity: 0.7, // AppButton (zusätzlich gedämpfter Text und Fläche)
  disabledCardOpacity: 0.6 // BaseCard
};

// Lade-Skeleton (AppSkeleton): Deckkraft am Tiefpunkt des Pulses.
export const Pulse = {
  dimOpacity: 0.5
};
