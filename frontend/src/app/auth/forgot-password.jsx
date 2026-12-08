import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { appLink, authClient, authErrorKey } from "@/api/client/authClient";
import AuthFooter from "@/components/auth/AuthFooter";
import AuthHeader from "@/components/auth/AuthHeader";
import FormError from "@/components/auth/FormError";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import AppText from "@/components/ui/AppText";
import BaseCard from "@/components/ui/BaseCard";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

// Schickt einen Link zum Zurücksetzen; er öffnet /auth/reset-password mit einem Token
export default function ForgotPasswordScreen() {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("auth");
  const params = useLocalSearchParams();
  const [emailInput, setEmailInput] = useState(typeof params.email === "string" ? params.email : "");
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const handleEmailChange = useCallback((text) => {
    setEmailInput(text);
    setSubmitError(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    setIsLoading(true);
    setSubmitError(null);
    try {
      const { error } = await authClient.requestPasswordReset({
        email: emailInput.trim(),
        redirectTo: appLink("/auth/reset-password")
      });
      // Echte Fehler (ungültige E-Mail, Rate Limit) anzeigen; eine unbekannte E-Mail meldet das Backend als Erfolg
      if (error) {
        setSubmitError(t(authErrorKey(error)));
        return;
      }
      setIsSent(true);
    } catch (error) {
      console.error("Passwort-Reset fehlgeschlagen:", error);
      setSubmitError(t("Something went wrong. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }, [emailInput, t]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ flex: 1, pointerEvents: "box-none" }}>
        <ScreenWrapper variant="plain">
          <AuthHeader showImageLogo={true} subtitle={t("Reset your password")} />

          <BaseCard
            style={{
              backgroundColor: MyTheme.glass,
              borderWidth: 0,
              marginHorizontal: Spacing.lg,
              paddingVertical: Spacing.xl,
              gap: Spacing.md
            }}
          >
            {isSent ? (
              <>
                {/* Immer dieselbe Meldung, damit niemand prüfen kann, welche E-Mail-Adressen registriert sind */}
                <AppText type="title">{t("Check your inbox")}</AppText>
                <AppText accessibilityLiveRegion="polite">
                  {t("If an account exists for this email, we sent you a link.")}
                </AppText>
                <AppButton title={t("Back to login")} onPress={() => router.replace("/auth/login")} />
              </>
            ) : (
              <>
                <AppInput
                  value={emailInput}
                  onChangeText={handleEmailChange}
                  placeholder={t("Email")}
                  bottomMargin={false}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  error={!!submitError}
                />
                <FormError message={submitError} />
                <AppButton
                  title={t("Send link")}
                  onPress={handleSubmit}
                  disabled={!emailInput.trim() || isLoading}
                  loading={isLoading}
                />
              </>
            )}
          </BaseCard>
          <AuthFooter text={t("Remembered it?")} linkText={t("Log in")} href="/auth/login" />
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
