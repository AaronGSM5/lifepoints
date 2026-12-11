import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { router } from "expo-router";

import { authClient, authErrorKey } from "@/api/client/authClient";
import { startLocalSession } from "@/api/client/session";
import AuthFooter from "@/components/auth/AuthFooter";
import AuthHeader from "@/components/auth/AuthHeader";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import BaseCard from "@/components/ui/BaseCard";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

export default function LoginScreen() {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("auth");

  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordIsShown, setPasswordIsShown] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  // Inline-Fehler statt Alert: Alert.alert ist im Web ein No-op
  const [loginError, setLoginError] = useState(null);

  const handleEmailChange = useCallback((text) => {
    setEmailInput(text);
    setLoginError(null);
  }, []);

  const handlePasswordChange = useCallback((text) => {
    setPasswordInput(text);
    setLoginError(null);
  }, []);

  const isLoginDisabled = useMemo(
    () => !emailInput || !passwordInput || isLoading,
    [emailInput, passwordInput, isLoading]
  );

  // Login über better-auth (eigenes Backend)
  const handleLogin = useCallback(async () => {
    if (!emailInput || !passwordInput) return;

    setIsLoading(true);
    setLoginError(null);
    try {
      const email = emailInput.trim();
      const { data, error } = await authClient.signIn.email({ email, password: passwordInput });

      if (error) {
        // Noch nicht bestätigt: better-auth verlangt erst den Link aus der Mail
        if (error.code === "EMAIL_NOT_VERIFIED") {
          router.push({ pathname: "/auth/email-verification", params: { email } });
          return;
        }
        setLoginError(t(authErrorKey(error)));
        return;
      }

      // Kein eigenes Navigieren: der Guard im Root-Layout leitet nach Home bzw. ins Onboarding um
      startLocalSession(data?.user);
    } catch (error) {
      console.error("Login fehlgeschlagen:", error);
      setLoginError(t("Something went wrong. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }, [emailInput, passwordInput, t]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ flex: 1, pointerEvents: "box-none" }}>
        <ScreenWrapper variant="plain">
          <AuthHeader showImageLogo={true} subtitle={t("Log in to continue")} />

          <BaseCard
            style={{
              backgroundColor: MyTheme.glass,
              borderWidth: 0,
              marginHorizontal: Spacing.lg,
              paddingVertical: Spacing.xl,
              gap: Spacing.md
            }}
          >
            <AppInput
              value={emailInput}
              onChangeText={handleEmailChange}
              placeholder={t("Email")}
              error={!!loginError}
              bottomMargin={false}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <AppInput
              value={passwordInput}
              onChangeText={handlePasswordChange}
              placeholder={t("Password")}
              error={loginError}
              secureTextEntry={passwordIsShown}
              bottomMargin={false}
              rightIcon={passwordIsShown ? "eyeOpen" : "eyeClosed"}
              onRightIconPress={() => setPasswordIsShown(!passwordIsShown)}
              rightIconLabel={passwordIsShown ? t("Show password") : t("Hide password")}
            />
            <AppButton title={t("Log in")} disabled={isLoginDisabled} loading={isLoading} onPress={handleLogin} />
            <AppButton
              title={t("Forgot password?")}
              variant="link"
              size="sm"
              onPress={() => router.push({ pathname: "/auth/forgot-password", params: { email: emailInput.trim() } })}
            />
          </BaseCard>
          <AuthFooter text={t("Don't have an account?")} linkText={t("Register")} href="/auth/register" />
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
