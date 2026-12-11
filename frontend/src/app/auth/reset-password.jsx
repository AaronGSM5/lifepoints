import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { authClient, authErrorKey } from "@/api/client/authClient";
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

// Ziel des Links aus der Passwort-Mail: das Backend leitet mit ?token=… hierher weiter
export default function ResetPasswordScreen() {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("auth");
  const { token, error: linkError } = useLocalSearchParams();
  const [passwordInput, setPasswordInput] = useState("");
  const [repeatPasswordInput, setRepeatPasswordInput] = useState("");
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  // Inline statt Alert, weil Alert.alert im Web nichts anzeigt
  const [submitError, setSubmitError] = useState(null);
  const [isTokenRejected, setIsTokenRejected] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const completeOnboarding = useStore((state) => state.setHasCompletedOnboarding);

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
        // Abgelaufener oder schon benutzter Link: in den "Link ungültig"-Zustand mit "Neuen Link anfordern"
        if (error.code === "INVALID_TOKEN") {
          setIsTokenRejected(true);
          return;
        }
        setSubmitError(t(authErrorKey(error)));
        return;
      }
      // Wer sein Passwort zurücksetzt, hat schon ein Konto: kein Onboarding mehr, auch auf einem frischen Gerät.
      // Erst nach Erfolg setzen, damit ein abgelaufener Link das Onboarding nicht überspringt.
      completeOnboarding(true);
      setIsDone(true);
    } catch (error) {
      console.error("Passwort zurücksetzen fehlgeschlagen:", error);
      setSubmitError(t("Something went wrong. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }, [passwordInput, token, t, completeOnboarding]);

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
            {!isDone && !isLinkValid && (
              <AppButton
                title={t("Request a new link")}
                variant="link"
                size="sm"
                onPress={() => router.replace("/auth/forgot-password")}
              />
            )}
          </BaseCard>
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
