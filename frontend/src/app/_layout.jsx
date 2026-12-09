import { memo, useEffect } from "react";
import { Platform, StyleSheet, UIManager, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import * as NavigationBar from "expo-navigation-bar";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";

import { authClient } from "@/api/client/authClient";
import { queryClient } from "@/api/client/queryClient";
import { clearLocalSession } from "@/api/client/session";
import { ErrorFallback } from "@/components/ErrorFallback";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useStoreHydrated } from "@/hooks/useStoreHydrated";
import useStore from "@/store/useStore";
import { getAuthRedirect } from "@/utils/authRedirect";

import "@/utils/i18n";

SplashScreen.preventAutoHideAsync();

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

if (Platform.OS === "web" && typeof console !== "undefined") {
  const originalWarn = console.warn;
  const originalError = console.error;

  console.warn = (...args) => {
    const msg = args[0];
    if (typeof msg === "string" && msg.includes("pointerEvents is deprecated")) {
      return;
    }
    originalWarn(...args);
  };

  console.error = (...args) => {
    const msg = args[0];
    if (typeof msg === "string" && msg.includes("Accessing element.ref was removed in React 19")) {
      return;
    }
    originalError(...args);
  };
}

export function ErrorBoundary({ error, retry }) {
  return <ErrorFallback error={error} resetError={retry} />;
}

const initialMetrics = {
  frame: { x: 0, y: 0, width: 0, height: 0 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 }
};

const TopNotchMask = memo(() => {
  const insets = useSafeAreaInsets();
  const MyTheme = useAppTheme();

  if (insets.top === 0) return null;

  return (
    <View
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: insets.top,
        backgroundColor: MyTheme.background,
        zIndex: 9999
      }}
    />
  );
});
TopNotchMask.displayName = "TopNotchMask";

const RedirectCover = () => {
  const MyTheme = useAppTheme();
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: MyTheme.background, zIndex: 10000 }]} />;
};

if (typeof window !== "undefined") {
  window.__TANSTACK_QUERY_CLIENT__ = queryClient;
}

export default function RootLayout() {
  const hasCompletedOnboarding = useStore((state) => state.hasCompletedOnboarding);
  const isAuthenticated = useStore((state) => state.isAuthenticated);

  const segments = useSegments();
  const router = useRouter();
  const hasHydrated = useStoreHydrated();

  const [loaded, error] = useFonts({
    "Inter-Regular": Inter_400Regular,
    "Inter-SemiBold": Inter_600SemiBold,
    "Inter-Bold": Inter_700Bold
  });

  // Bereit erst, wenn Fonts geladen UND Login-/Onboarding-Status aus AsyncStorage gelesen sind.
  // Sonst greift der Türsteher mit den Standardwerten und schickt Eingeloggte ins Onboarding.
  const isReady = (loaded || !!error) && hasHydrated;

  // Ziel des Türstehers schon beim Rendern bestimmen: Solange eine Umleitung aussteht,
  // zeigt die App weder Splash-Ende noch den falschen Screen (z. B. das Onboarding unter "/").
  const redirectTarget = isReady
    ? getAuthRedirect({ segment: segments[0], hasCompletedOnboarding, isAuthenticated })
    : null;
  const isRedirecting = redirectTarget !== null;

  useEffect(() => {
    if (isReady && !isRedirecting) {
      SplashScreen.hideAsync();
      useStore.getState().setAppReady(true);
    }
  }, [isReady, isRedirecting]);

  useEffect(() => {
    const hideNavigationBar = async () => {
      if (Platform.OS === "android") {
        try {
          await NavigationBar.setVisibilityAsync("hidden");
          await NavigationBar.setBehaviorAsync("overlay-swipe");
        } catch (e) {
          console.warn("Konnte Android NavBar nicht verstecken", e);
        }
      }
    };

    hideNavigationBar();
  }, []);

  useEffect(() => {
    // Erst nach der Hydration prüfen: sonst überschreibt der gespeicherte Stand das Ergebnis des Checks
    if (!hasHydrated) return;

    // Gespeicherte better-auth-Session prüfen (Konten liegen im eigenen Backend)
    const checkSession = async () => {
      try {
        const { data, error } = await authClient.getSession();
        // Serverfehler (z. B. 500) sind kein Logout: Status behalten, nur eine fehlende Session meldet ab
        if (error) return;
        if (data?.user?.emailVerified) {
          useStore.getState().login();
        } else {
          clearLocalSession();
        }
      } catch {
        // Backend nicht erreichbar: letzten bekannten Login-Status behalten
      }
    };

    checkSession();
  }, [hasHydrated]);

  useEffect(() => {
    if (!redirectTarget) return;

    console.log(`➡️ Türsteher: Leite um zu ${redirectTarget}`);
    router.replace(redirectTarget);
  }, [redirectTarget, router]);

  if (!isReady) {
    return null;
  }

  return (
    <View style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={Platform.OS === "web" ? initialMetrics : undefined}>
        <QueryClientProvider client={queryClient}>
          <StatusBar style={"auto"} translucent backgroundColor="transparent" />

          <TopNotchMask />

          <Stack
            screenOptions={{
              headerShown: false,
              gestureEnabled: true,
              gestureDirection: "horizontal",
              animation: Platform.OS === "ios" ? "default" : "slide_from_right"
            }}
          >
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="auth" />
            <Stack.Screen name="post/create" />
            <Stack.Screen name="setting" />
            <Stack.Screen name="journal" />
            <Stack.Screen
              name="task-completed"
              options={{
                presentation: "transparentModal",
                animation: "none"
              }}
            />
          </Stack>

          {/* Deckt den Stack ab, bis die Umleitung angekommen ist (Web hat keinen Splash-Screen) */}
          {isRedirecting && <RedirectCover />}
        </QueryClientProvider>
      </SafeAreaProvider>
    </View>
  );
}
