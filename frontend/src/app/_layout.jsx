import { memo, useCallback, useEffect, useState } from "react";
import { Platform, UIManager, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import * as NavigationBar from "expo-navigation-bar";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";

import { authClient } from "@/api/client/authClient";
import { queryClient } from "@/api/client/queryClient";
import { clearLocalSession, startLocalSession } from "@/api/client/session";
import { ErrorFallback } from "@/components/ErrorFallback";
import StartupLoader from "@/components/layout/StartupLoader";
import LevelUpHost from "@/components/LevelUpHost";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useStoreHydrated } from "@/hooks/useStoreHydrated";
import useStore from "@/store/useStore";

import "@/utils/i18n";

SplashScreen.preventAutoHideAsync();

// Höchstens so lange wartet der Start auf den Session-Check (langsames Netz, Backend hängt)
const SESSION_CHECK_TIMEOUT_MS = 3000;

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

if (typeof window !== "undefined") {
  window.__TANSTACK_QUERY_CLIENT__ = queryClient;
}

export default function RootLayout() {
  const needsOnboarding = useStore((state) => state.needsOnboarding);
  const isAuthenticated = useStore((state) => state.isAuthenticated);

  const hasHydrated = useStoreHydrated();

  const [loaded, error] = useFonts({
    "Inter-Regular": Inter_400Regular,
    "Inter-SemiBold": Inter_600SemiBold,
    "Inter-Bold": Inter_700Bold
  });

  // true, sobald der Session-Check geantwortet hat oder der Timeout abgelaufen ist
  const [sessionChecked, setSessionChecked] = useState(false);
  // true ab dem ersten fertigen Start: danach blendet ein Login die App nicht mehr aus
  const [started, setStarted] = useState(false);

  // Bereit erst, wenn Fonts geladen UND Login-/Onboarding-Status aus AsyncStorage gelesen sind.
  // Sonst wählen die Guards mit den Standardwerten und schicken Eingeloggte zum Login.
  // Lokal Eingeloggte warten zusätzlich auf den Session-Check: sonst ist bei abgelaufener Session kurz Home zu sehen.
  // Meldet der Check ab, wird isAuthenticated false und die App startet direkt auf dem Login.
  // Ausgeloggte starten sofort; eine noch gültige Session führt sie danach nach Home.
  // Nach dem Start bleibt die App bereit: ein Login vor Ende des Checks würde sonst alles abbauen (weißer Bildschirm).
  const isReady = started || ((loaded || !!error) && hasHydrated && (sessionChecked || !isAuthenticated));

  // Der Start-Loader (nach kurzer Verzögerung) löst den nativen Splash ab, ohne Lücke dazwischen
  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync();
      setStarted(true);
    }
  }, [isReady]);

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
        // Gleicht auch den Onboarding-Status mit dem Konto ab (z. B. auf einem anderen Gerät erledigt)
        if (data?.user?.emailVerified) {
          startLocalSession(data.user);
        } else {
          clearLocalSession();
        }
      } catch {
        // Backend nicht erreichbar: letzten bekannten Login-Status behalten
      } finally {
        clearTimeout(timeout);
        setSessionChecked(true);
      }
    };

    // Antwortet das Backend nicht, startet die App mit dem gespeicherten Status
    const timeout = setTimeout(() => setSessionChecked(true), SESSION_CHECK_TIMEOUT_MS);
    checkSession();

    return () => clearTimeout(timeout);
  }, [hasHydrated]);

  // Fonts und gespeicherter Status sind da, nur der Session-Check läuft noch: Start-Loader zeigen
  // Fester key und in beiden Zweigen Kind eines View: sonst baut React den Loader beim Wechsel auf "bereit" neu auf
  // und er verschwindet mitten im Zeichnen
  const startupLoader = <StartupLoader key="startup-loader" ready={isReady} onShown={hideSplash} />;
  const shellReady = started || ((loaded || !!error) && hasHydrated);

  if (!isReady) {
    return shellReady ? <View style={{ flex: 1 }}>{startupLoader}</View> : null;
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
            {/* Geschützte Routen: abgelehnte Screens rendern nie, Expo Router springt auf den ersten erlaubten.
                Jede Route unter src/app/ muss in genau einem Guard stehen. Die Reihenfolge ist wichtig:
                Der erste Screen jedes Guards ist das Ziel der Umleitung und darf keinen eigenen Navigator haben,
                sonst steht im Web eine falsche URL in der Adresszeile (z. B. /auth/email-verification). */}
            <Stack.Protected guard={isAuthenticated && !needsOnboarding}>
              {/* index leitet per Redirect nach /home */}
              <Stack.Screen name="index" />
              {/* Unbekannte URLs: +not-found leitet Eingeloggte nach /home. Ausgeloggte und neue Konten sperrt dieser
                  Guard, Expo Router springt dann wie bei / auf das Ziel ihres Guards (Login bzw. Onboarding). */}
              <Stack.Screen name="+not-found" />
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="post/create" />
              <Stack.Screen name="post/details" />
              <Stack.Screen name="setting" />
              <Stack.Screen name="journal" />
              <Stack.Screen name="task/[id]" />
              <Stack.Screen name="user/[username]" />
              <Stack.Screen
                name="task-completed"
                options={{
                  presentation: "transparentModal",
                  animation: "none"
                }}
              />
            </Stack.Protected>

            {/* Neues Konto nach dem ersten Login: einmal das Onboarding, danach Home (Status am Konto, nicht am Gerät) */}
            <Stack.Protected guard={isAuthenticated && needsOnboarding}>
              <Stack.Screen name="onboarding" />
            </Stack.Protected>

            {/* Ausgeloggt: alle Auth-Screens, unabhängig vom Gerät. Links aus E-Mails (E-Mail bestätigen → Login)
                funktionieren so überall. Login steht vorne: Ziel der Umleitung. */}
            <Stack.Protected guard={!isAuthenticated}>
              <Stack.Screen name="auth/login" />
              <Stack.Screen name="auth/register" />
              <Stack.Screen name="auth/email-verification" />
              <Stack.Screen name="auth/forgot-password" />
            </Stack.Protected>

            {/* Link aus der Passwort-Mail: erreichbar mit und ohne Login (z. B. im Browser noch angemeldet).
                Steht am Ende, damit er nie Ziel einer Umleitung wird. */}
            <Stack.Protected guard={true}>
              <Stack.Screen name="auth/reset-password" />
            </Stack.Protected>
          </Stack>

          {/* Level-Up-Fenster über jedem Screen der App, nicht nur auf Home. Nur im App-Guard: liest GET /me,
              das auf Auth- und Onboarding-Screens nur fehlschlagen kann. */}
          {isAuthenticated && !needsOnboarding && <LevelUpHost />}
        </QueryClientProvider>
      </SafeAreaProvider>

      {/* Blendet nach dem Zeichnen des LP aus; war der Start schnell, wird er nie sichtbar */}
      {startupLoader}
    </View>
  );
}
