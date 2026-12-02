import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, KeyboardAvoidingView, Platform, View } from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { appLink, authClient } from "@/api/client/authClient";
import AuthFooter from "@/components/auth/AuthFooter";
import AuthHeader from "@/components/auth/AuthHeader";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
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

  const handleSubmit = useCallback(async () => {
    setIsLoading(true);
    try {
      await authClient.requestPasswordReset({
        email: emailInput.trim(),
        redirectTo: appLink("/auth/reset-password")
      });
    } catch (error) {
      console.error("Passwort-Reset fehlgeschlagen:", error);
    } finally {
      setIsLoading(false);
      // Immer dieselbe Meldung, damit niemand prüfen kann, welche E-Mail-Adressen registriert sind
      Alert.alert(t("Check your inbox"), t("If an account exists for this email, we sent you a link."));
      router.replace("/auth/login");
    }
  }, [emailInput, t]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ flex: 1, pointerEvents: "box-none" }}>
        <ScreenWrapper variant="plain">
          <AuthHeader showImageLogo={true} subtitle={t("Reset your password")} />

          <BaseCard
            style={{
              backgroundColor: MyTheme.glas,
              borderWidth: 0,
              marginHorizontal: Spacing.lg,
              paddingVertical: Spacing.xl,
              gap: Spacing.md
            }}
          >
            <AppInput
              value={emailInput}
              onChangeText={setEmailInput}
              placeholder="E-Mail"
              bottomMargin={false}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <AppButton
              title={t("Send link")}
              onPress={handleSubmit}
              disabled={!emailInput.trim() || isLoading}
              loading={isLoading}
            />
          </BaseCard>
          <AuthFooter text={t("Remembered it?")} linkText={t("Log in")} href="/auth/login" />
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
