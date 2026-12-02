import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, KeyboardAvoidingView, Platform, View } from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import { authClient } from "@/api/client/authClient";
import AuthHeader from "@/components/auth/AuthHeader";
import PasswordInput from "@/components/auth/PasswordInput";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import AppButton from "@/components/ui/AppButton";
import BaseCard from "@/components/ui/BaseCard";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

// Ziel des Links aus der Passwort-Mail: das Backend leitet mit ?token=… hierher weiter
export default function ResetPasswordScreen() {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("auth");
  const { token, error: linkError } = useLocalSearchParams();
  const [passwordInput, setPasswordInput] = useState("");
  const [repeatPasswordInput, setRepeatPasswordInput] = useState("");
  const [isPasswordValid, setIsPasswordValid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const passwordsMatch = passwordInput.length > 0 && passwordInput === repeatPasswordInput;
  const isLinkValid = typeof token === "string" && token.length > 0 && !linkError;
  const isSubmitDisabled = useMemo(
    () => !isLinkValid || !isPasswordValid || !passwordsMatch || isLoading,
    [isLinkValid, isPasswordValid, passwordsMatch, isLoading]
  );

  const handleSubmit = useCallback(async () => {
    setIsLoading(true);
    try {
      const { error } = await authClient.resetPassword({ newPassword: passwordInput, token });
      if (error) {
        Alert.alert(t("Reset failed"), t("The link is invalid or has expired."));
        return;
      }
      Alert.alert(t("Password changed"), t("You can now log in with your new password."));
      router.replace("/auth/login");
    } catch (error) {
      console.error("Passwort zurücksetzen fehlgeschlagen:", error);
      Alert.alert(t("Reset failed"), t("Something went wrong. Please try again."));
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
            subtitle={isLinkValid ? t("Choose a new password") : t("The link is invalid or has expired.")}
          />

          <BaseCard
            style={{
              backgroundColor: MyTheme.glas,
              borderWidth: 0,
              marginHorizontal: Spacing.lg,
              paddingVertical: Spacing.xl,
              gap: Spacing.md
            }}
          >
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
            />
            <AppButton
              title={t("Save password")}
              onPress={handleSubmit}
              disabled={isSubmitDisabled}
              loading={isLoading}
            />
            {!isLinkValid && (
              <AppButton
                title={t("Request a new link")}
                variant="ghost"
                size="sm"
                textStyle={{ color: MyTheme.primaryAccentText }}
                onPress={() => router.replace("/auth/forgot-password")}
              />
            )}
          </BaseCard>
        </ScreenWrapper>
      </View>
    </KeyboardAvoidingView>
  );
}
