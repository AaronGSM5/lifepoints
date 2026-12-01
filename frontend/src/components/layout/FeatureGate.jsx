import { useEffect } from "react";

import { useRouter, useSegments } from "expo-router";

import { useFeatureFlags } from "@/api/config/useFeatureFlags";
import TrophyPopup from "@/components/ui/TrophyPopup";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { isRouteEnabled } from "@/utils/featureHelpers";

// Setzt die Feature Flags app-weit durch:
// - leitet von Routen deaktivierter Features (auch Deep Links) auf Home um
// - startet feature-abhängige Nebeneffekte (Push-Registrierung, Trophäen-Popup) nur, wenn das Feature an ist
// Muss innerhalb des QueryClientProvider gerendert werden.
export default function FeatureGate() {
  const { isEnabled, isLoading } = useFeatureFlags();
  const segments = useSegments();
  const router = useRouter();

  const isCurrentRouteEnabled = isRouteEnabled(segments, isEnabled);

  useEffect(() => {
    if (isLoading || isCurrentRouteEnabled) return;
    router.replace("/(tabs)/home");
  }, [isLoading, isCurrentRouteEnabled, router]);

  usePushNotifications(isEnabled("notifications"));

  return isEnabled("trophies") ? <TrophyPopup /> : null;
}
