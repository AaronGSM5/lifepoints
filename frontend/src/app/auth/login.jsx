import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, View } from "react-native";

import { router } from "expo-router";

import { authClient, authErrorKey } from "@/api/client/authClient";
import AuthFooter from "@/components/auth/AuthFooter";
import AuthHeader from "@/components/auth/AuthHeader";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import BaseCard from "@/components/ui/BaseCard";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import useStore from "@/store/useStore";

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
      const { error } = await authClient.signIn.email({ email, password: passwordInput });

      if (error) {
        // Noch nicht bestätigt: better-auth verlangt erst den Link aus der Mail
        if (error.code === "EMAIL_NOT_VERIFIED") {
          router.push({ pathname: "/auth/email-verification", params: { email } });
          return;
        }
        setLoginError(t(authErrorKey(error)));
        return;
      }

      useStore.getState().login();
      router.replace("/home");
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
              backgroundColor: MyTheme.glas,
              borderWidth: 0,
              marginHorizontal: Spacing.lg,
              paddingVertical: Spacing.xl,
              gap: Spacing.md
            }}
          >
            <AppInput
              value={emailInput}
              onChangeText={handleEmailChange}
              placeholder="E-Mail"
              error={!!loginError}
              bottomMargin={false}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <AppInput
              value={passwordInput}
              onChangeText={handlePasswordChange}
              placeholder="Password"
              error={loginError}
              secureTextEntry={passwordIsShown}
              bottomMargin={false}
              rightIcon={passwordIsShown ? "eyeOpen" : "eyeClosed"}
              onRightIconPress={() => setPasswordIsShown(!passwordIsShown)}
              rightIconLabel={passwordIsShown ? t("Show password") : t("Hide password")}
            />
            <AppButton
              title={isLoading ? "Logging in..." : "Log in"}
              disabled={isLoginDisabled}
              onPress={handleLogin}
            />
            <AppButton
              title={t("Forgot password?")}
              variant="ghost"
              size="sm"
              textStyle={{ color: MyTheme.primaryAccentText }}
              onPress={() => router.push({ pathname: "/auth/forgot-password", params: { email: emailInput.trim() } })}
            />
          </BaseCard>
          <AuthFooter text={t("Don't have an account?")} linkText={t("Register")} href="/auth/register" />
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
