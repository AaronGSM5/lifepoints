import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useRouter } from "expo-router";

import { appLink, authClient, authErrorKey } from "@/api/client/authClient";
import AuthFooter from "@/components/auth/AuthFooter";
import AuthHeader from "@/components/auth/AuthHeader";
import FormError from "@/components/auth/FormError";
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
  // Fehler vom Server: am betroffenen Feld (username/email) oder allgemein (field: null).
  // Inline statt Alert, weil Alert.alert im Web nichts anzeigt.
  const [submitError, setSubmitError] = useState(null);

  // Ein Server-Fehler verschwindet, sobald das betroffene Feld (oder bei allgemeinen Fehlern irgendeines) geändert wird
  const clearSubmitError = useCallback(
    (field) => setSubmitError((current) => (current && (!current.field || current.field === field) ? null : current)),
    []
  );

  const handleNameChange = useCallback(
    (text) => {
      setNameInput(text);
      clearSubmitError("username");
    },
    [clearSubmitError]
  );

  const handleEmailChange = useCallback(
    (text) => {
      setEmailInput(text);
      clearSubmitError("email");
    },
    [clearSubmitError]
  );

  const handlePasswordChange = useCallback(
    (text) => {
      setPasswordInput(text);
      clearSubmitError("password");
    },
    [clearSubmitError]
  );

  const handleRepeatPasswordChange = useCallback(
    (text) => {
      setRepeatPasswordInput(text);
      clearSubmitError("password");
    },
    [clearSubmitError]
  );

  // Registrierung über better-auth; danach muss die E-Mail bestätigt werden (Link in der Mail)
  const handleRegister = useCallback(async () => {
    try {
      setIsLoading(true);
      setSubmitError(null);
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
        const code = error.code ?? "";
        const field = code.startsWith("USERNAME_IS_ALREADY_TAKEN")
          ? "username"
          : code.startsWith("USER_ALREADY_EXISTS")
            ? "email"
            : null;
        setSubmitError({ field, message: t(authErrorKey(error)) });
        return;
      }

      router.replace({ pathname: "/auth/email-verification", params: { email } });
    } catch (error) {
      console.error("register error ", error);
      setSubmitError({ field: null, message: t("Something went wrong. Please try again.") });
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

  const usernameServerError = submitError?.field === "username" ? submitError.message : null;
  const emailServerError = submitError?.field === "email" ? submitError.message : null;
  const generalServerError = submitError && !submitError.field ? submitError.message : null;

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
              backgroundColor: MyTheme.glass,
              borderWidth: 0,
              marginHorizontal: Spacing.lg,
              paddingVertical: Spacing.xl,
              gap: Spacing.md
            }}
          >
            <AppInput
              value={nameInput}
              onChangeText={handleNameChange}
              placeholder={t("Username")}
              bottomMargin={false}
              isValid={!usernameServerError && isNameValidFlag && nameInput.length > 0}
              error={
                usernameServerError ??
                (!isNameValidFlag && nameInput.length > 0
                  ? t("3–30 characters: letters, numbers, dot and underscore")
                  : null)
              }
            />
            <AppInput
              value={emailInput}
              onChangeText={handleEmailChange}
              onFocus={() => setEmailTouched(false)}
              onBlur={() => setEmailTouched(true)}
              placeholder={t("Email")}
              bottomMargin={false}
              keyboardType="email-address"
              autoCapitalize="none"
              isValid={!emailServerError && emailTouched && isEmailValidFlag && emailInput.length > 0}
              error={
                emailServerError ??
                (emailTouched && !isEmailValidFlag && emailInput.length > 0
                  ? t("Please enter a valid email address.")
                  : null)
              }
            />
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
              isValid={passwordsMatch}
              error={passwordsFilled && !passwordsMatch ? t("The passwords don't match.") : null}
            />

            <FormError message={generalServerError} />

            <AppButton title={t("Register")} onPress={handleRegister} disabled={isSubmitDisabled} loading={isLoading} />
          </BaseCard>

          <AuthFooter text={t("Already have an account?")} linkText={t("Log in")} href="/auth/login" />
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
