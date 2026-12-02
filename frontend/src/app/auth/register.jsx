import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useRouter } from "expo-router";

import { appLink, authClient, authErrorKey } from "@/api/client/authClient";
import AuthFooter from "@/components/auth/AuthFooter";
import AuthHeader from "@/components/auth/AuthHeader";
import PasswordInput from "@/components/auth/PasswordInput";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import BaseCard from "@/components/ui/BaseCard";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

export default function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation("auth");
  const MyTheme = useAppTheme();
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [repeatPasswordInput, setRepeatPasswordInput] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordValid, setIsPasswordValid] = useState(false);

  // Registrierung über better-auth; danach muss die E-Mail bestätigt werden (Link in der Mail)
  const handleRegister = useCallback(async () => {
    try {
      setIsLoading(true);
      const email = emailInput.trim();
      const username = nameInput.trim();

      const { error } = await authClient.signUp.email({
        email,
        password: passwordInput,
        name: username,
        username,
        // Nach dem Klick auf den Bestätigungslink zurück in die App zum Login
        callbackURL: appLink("/auth/login")
      });

      if (error) {
        Alert.alert(t("Registration failed"), t(authErrorKey(error)));
        return;
      }

      router.replace({ pathname: "/auth/email-verification", params: { email } });
    } catch (error) {
      console.error("register error ", error);
      Alert.alert(t("Registration failed"), t("Something went wrong. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }, [emailInput, nameInput, passwordInput, router, t]);

  // Wie im Backend: 3–30 Zeichen, Buchstaben, Zahlen, Punkt und Unterstrich
  const isNameValid = useCallback((name) => /^[a-zA-Z0-9_.]{3,30}$/.test(name.trim()), []);

  const isEmailValid = useCallback((email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  }, []);

  const isNameValidFlag = isNameValid(nameInput);
  const isEmailValidFlag = isEmailValid(emailInput);

  const passwordsFilled = passwordInput && repeatPasswordInput;
  const passwordsMatch = passwordsFilled && passwordInput === repeatPasswordInput;

  const isSubmitDisabled = useMemo(
    () => !nameInput || !emailInput || !isPasswordValid || !passwordsMatch || !isEmailValidFlag || !isNameValidFlag,
    [nameInput, emailInput, isPasswordValid, passwordsMatch, isEmailValidFlag, isNameValidFlag]
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, pointerEvents: "box-none" }}>
        <ScreenWrapper variant="plain">
          <AuthHeader showImageLogo={true} subtitle={t("Register to continue")} />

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
              value={nameInput}
              onChangeText={setNameInput}
              placeholder={t("Username")}
              bottomMargin={false}
              isValid={isNameValidFlag && nameInput.length > 0}
              error={!isNameValidFlag && nameInput.length > 0 ? t("3–30 characters: letters, numbers, dot and underscore") : null}
            />
            <AppInput
              value={emailInput}
              onChangeText={setEmailInput}
              onFocus={() => setEmailTouched(false)}
              onBlur={() => setEmailTouched(true)}
              placeholder="E-Mail"
              bottomMargin={false}
              keyboardType="email-address"
              autoCapitalize="none"
              isValid={emailTouched && isEmailValidFlag && emailInput.length > 0}
              error={emailTouched && !isEmailValidFlag && emailInput.length > 0 ? "Invalid email address" : null}
            />
            <PasswordInput
              variant="new"
              value={passwordInput}
              onChangeText={setPasswordInput}
              onValidationChange={setIsPasswordValid}
              bottomMargin={false}
              showErrorMessage={false}
            />

            <PasswordInput
              variant="repeat"
              value={repeatPasswordInput}
              onChangeText={setRepeatPasswordInput}
              compareTo={passwordInput}
              bottomMargin={false}
              isValid={passwordsMatch}
              error={passwordsFilled && !passwordsMatch ? "Passwords do not match" : null}
            />

            <AppButton title={t("Register")} onPress={handleRegister} disabled={isSubmitDisabled} loading={isLoading} />
          </BaseCard>

          <AuthFooter text={t("Already have an account?")} linkText={t("Log in")} href="/auth/login" />
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
