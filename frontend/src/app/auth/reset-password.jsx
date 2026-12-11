import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { authClient, authErrorKey } from "@/api/client/authClient";
import { clearLocalSession } from "@/api/client/session";
import AuthHeader from "@/components/auth/AuthHeader";
import FormError from "@/components/auth/FormError";
import PasswordInput from "@/components/auth/PasswordInput";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import BaseCard from "@/components/ui/BaseCard";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import useStore from "@/store/useStore";

// Nach dem Reset die Session dieses Geräts beenden. Gehört sie zum selben Konto, hat der Server sie schon
// widerrufen (revokeSessionsOnPasswordReset); gehört sie zu einem anderen Konto, beendet signOut sie hier.
// Kein eigenes Navigieren: der Screen bleibt in beiden Zuständen erreichbar und zeigt den Erfolg.
const endSessionAfterReset = async () => {
  try {
    await authClient.signOut();
  } catch (error) {
    console.warn("Abmelden nach Passwort-Reset fehlgeschlagen:", error?.message);
  } finally {
    clearLocalSession();
  }
};

// Ziel des Links aus der Passwort-Mail: das Backend leitet mit ?token=… hierher weiter.
// Erreichbar mit und ohne Login (eigener Guard in src/app/_layout.jsx).
export default function ResetPasswordScreen() {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("auth");
  const isAuthenticated = useStore((state) => state.isAuthenticated);
  const { token, error: linkError } = useLocalSearchParams();
  const [passwordInput, setPasswordInput] = useState("");
  const [repeatPasswordInput, setRepeatPasswordInput] = useState("");
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // Inline statt Alert, weil Alert.alert im Web nichts anzeigt
  const [submitError, setSubmitError] = useState(null);
  const [isTokenRejected, setIsTokenRejected] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const handlePasswordChange = useCallback((text) => {
    setPasswordInput(text);
    setSubmitError(null);
  }, []);

  const handleRepeatPasswordChange = useCallback((text) => {
    setRepeatPasswordInput(text);
    setSubmitError(null);
  }, []);

  const passwordsMatch = passwordInput.length > 0 && passwordInput === repeatPasswordInput;
  const isLinkValid = typeof token === "string" && token.length > 0 && !linkError && !isTokenRejected;
  const isSubmitDisabled = useMemo(
    () => !isLinkValid || !isPasswordValid || !passwordsMatch || isLoading,
    [isLinkValid, isPasswordValid, passwordsMatch, isLoading]
  );

  const handleSubmit = useCallback(async () => {
    setIsLoading(true);
    setSubmitError(null);
    try {
      const { error } = await authClient.resetPassword({ newPassword: passwordInput, token });
      if (error) {
        // Abgelaufener oder schon benutzter Link: in den "Link ungültig"-Zustand
        // (ausgeloggt mit "Neuen Link anfordern", eingeloggt mit Hinweis und "Zurück zur App")
        if (error.code === "INVALID_TOKEN") {
          setIsTokenRejected(true);
          return;
        }
        setSubmitError(t(authErrorKey(error)));
        return;
      }
      // Status direkt aus dem Store lesen: der Wert aus dem Render kann während des Requests veraltet sein
      if (useStore.getState().isAuthenticated) {
        await endSessionAfterReset();
      }
      setIsDone(true);
    } catch (error) {
      console.error("Passwort zurücksetzen fehlgeschlagen:", error);
      setSubmitError(t("Something went wrong. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }, [passwordInput, token, t]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ flex: 1, pointerEvents: "box-none" }}>
        <ScreenWrapper variant="plain">
          <AuthHeader
            showImageLogo={true}
            subtitle={
              isDone
                ? t("Password changed")
                : isLinkValid
                  ? t("Choose a new password")
                  : t("The link is invalid or has expired.")
            }
          />

          <BaseCard
            style={{
              backgroundColor: MyTheme.glass,
              borderWidth: 0,
              marginHorizontal: Spacing.lg,
              paddingVertical: Spacing.xl,
              gap: Spacing.md
            }}
          >
            {isDone ? (
              <>
                <AppText accessibilityLiveRegion="polite">{t("You can now log in with your new password.")}</AppText>
                <AppButton title={t("Back to login")} onPress={() => router.replace("/auth/login")} />
              </>
            ) : (
              <>
                <PasswordInput
                  variant="new"
                  value={passwordInput}
                  onChangeText={handlePasswordChange}
                  onValidationChange={setIsPasswordValid}
                  bottomMargin={false}
                  showErrorMessage={false}
                />
                <PasswordInput
                  variant="repeat"
                  value={repeatPasswordInput}
                  onChangeText={handleRepeatPasswordChange}
                  compareTo={passwordInput}
                  bottomMargin={false}
                />
                <FormError message={submitError} />
                <AppButton
                  title={t("Save password")}
                  onPress={handleSubmit}
                  disabled={isSubmitDisabled}
                  loading={isLoading}
                />
              </>
            )}
            {/* "Passwort vergessen" ist nur ausgeloggt erreichbar: Eingeloggte bekommen einen Hinweis und den Weg zurück */}
            {!isDone && !isLinkValid && !isAuthenticated && (
              <AppButton
                title={t("Request a new link")}
                variant="link"
                size="sm"
                onPress={() => router.replace("/auth/forgot-password")}
              />
            )}
            {!isDone && !isLinkValid && isAuthenticated && (
              <>
                <AppText>{t("To request a new link, log out and choose \"Forgot password?\".")}</AppText>
                <AppButton
                  title={t("Back to the app")}
                  variant="link"
                  size="sm"
                  onPress={() => router.replace("/home")}
                />
              </>
            )}
          </BaseCard>
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
