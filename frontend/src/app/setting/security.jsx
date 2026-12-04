import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Switch, View } from "react-native";

import { router } from "expo-router";

import { authClient, authErrorKey } from "@/api/client/authClient";
import { clearLocalSession } from "@/api/client/session";
import FormError from "@/components/auth/FormError";
import { Icon } from "@/components/icons/Icon";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import SettingsSection from "@/components/settings/SettingsSection";
import AppButton from "@/components/ui/AppButton";
import AppInput from "@/components/ui/AppInput";
import AppText from "@/components/ui/AppText";
import ScreenTitle from "@/components/ui/ScreenTitle";
import Separator from "@/components/ui/Separator";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

export default function SecurityScreen() {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("settings");
  const [isBiometricsEnabled, setIsBiometricsEnabled] = useState(true);
  const [isTwoFactorEnabled, setIsTwoFactorEnabled] = useState(false);

  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  });
  const [isSaving, setIsSaving] = useState(false);
  // Rückmeldungen inline statt per Alert: Alert.alert zeigt im Web nichts an
  const [passwordError, setPasswordError] = useState(null);
  const [isPasswordChanged, setIsPasswordChanged] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const updatePassword = useCallback((field, value) => {
    setPasswords((current) => ({ ...current, [field]: value }));
    // Die Lösch-Rückfrage gilt für das eingegebene Passwort: ändert es sich, muss neu bestätigt werden
    if (field === "current") setIsConfirmingDelete(false);
    setPasswordError(null);
    setIsPasswordChanged(false);
    setDeleteError(null);
  }, []);

  const isSamePassword = passwords.new.length > 0 && passwords.new === passwords.current;
  const isConfirmMismatch = passwords.confirm.length > 0 && passwords.new !== passwords.confirm;

  // Passwort ändern über better-auth; andere Geräte werden dabei abgemeldet
  const handlePasswordChange = useCallback(async () => {
    setIsSaving(true);
    setPasswordError(null);
    setIsPasswordChanged(false);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.new,
        revokeOtherSessions: true
      });
      if (error) {
        setPasswordError(t(`auth:${authErrorKey(error)}`));
        return;
      }
      setPasswords({ current: "", new: "", confirm: "" });
      setIsPasswordChanged(true);
    } catch (error) {
      console.error("Passwort ändern fehlgeschlagen:", error);
      setPasswordError(t("auth:Something went wrong. Please try again."));
    } finally {
      setIsSaving(false);
    }
  }, [passwords, t]);

  // Zur Sicherheit verlangt better-auth beim Löschen das aktuelle Passwort.
  // Die Rückfrage steht direkt unter dem Button (statt Alert mit Buttons, der im Web nie erscheint).
  const handleDeleteAccount = useCallback(() => {
    setDeleteError(null);
    if (!passwords.current) {
      setDeleteError(t("Please enter your current password above to delete your account."));
      return;
    }
    setIsConfirmingDelete(true);
  }, [passwords, t]);

  const deleteAccount = useCallback(async () => {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const { error } = await authClient.deleteUser({ password: passwords.current });
      if (error) {
        setDeleteError(t(`auth:${authErrorKey(error)}`));
        setIsDeleting(false);
        return;
      }
      // Kein setIsDeleting(false) nach Erfolg: der Screen wird durch die Navigation verlassen
      clearLocalSession();
      router.replace("/auth/login");
    } catch (error) {
      console.error("Konto löschen fehlgeschlagen:", error);
      setDeleteError(t("auth:Something went wrong. Please try again."));
      setIsDeleting(false);
    }
  }, [passwords, t]);

  return (
    <ScreenWrapper variant="stack">
      <ScreenTitle title={t("Security & Login")} subtitle={t("Manage your password and how you sign in.")} />
      <SettingsSection title={t("Change Password")}>
        <AppInput
          label={t("Current Password")}
          placeholder="••••••••"
          secureTextEntry
          value={passwords.current}
          onChangeText={(txt) => updatePassword("current", txt)}
        />
        <View style={{ height: Spacing.md }} />
        <AppInput
          label={t("New Password")}
          placeholder="••••••••"
          secureTextEntry
          value={passwords.new}
          onChangeText={(txt) => updatePassword("new", txt)}
          error={isSamePassword ? t("auth:Your new password must be different from your old one.") : null}
        />
        <View style={{ height: Spacing.md }} />
        <AppInput
          label={t("Confirm Password")}
          placeholder="••••••••"
          secureTextEntry
          value={passwords.confirm}
          onChangeText={(txt) => updatePassword("confirm", txt)}
          error={isConfirmMismatch ? t("auth:The passwords don't match.") : null}
        />
        <View style={{ height: Spacing.sm }} />
        <FormError message={passwordError} />
        {isPasswordChanged && (
          <AppText style={[styles.successText, { color: MyTheme.primaryAccentText }]} accessibilityLiveRegion="polite">
            {t("Your password has been updated.")}
          </AppText>
        )}
        <AppButton
          title={t("Update Password")}
          onPress={handlePasswordChange}
          style={{ marginTop: Spacing.md }}
          disabled={!passwords.current || !passwords.new || passwords.new !== passwords.confirm || isSamePassword || isSaving}
          loading={isSaving}
          variant={"outline"}
        />
      </SettingsSection>

      <SettingsSection title={t("Security & Access")}>
        <View style={styles.row}>
          <View style={styles.rowContent}>
            <AppText bold>{t("FaceID / Fingerprint")}</AppText>
            <AppText type="caption">{t("Faster Login")}</AppText>
          </View>
          <Switch value={isBiometricsEnabled} onValueChange={setIsBiometricsEnabled} trackColor={styles.switch} />
        </View>
        <Separator />
        <View style={styles.row}>
          <View style={styles.rowContent}>
            <AppText bold>{t("Two-factor authentication")}</AppText>
            <AppText type="caption">{t("Additional protection via email")}</AppText>
          </View>
          <Switch value={isTwoFactorEnabled} onValueChange={setIsTwoFactorEnabled} trackColor={styles.switch} />
        </View>
      </SettingsSection>

      <View style={[styles.section, styles.deleteSection]}>
        {isConfirmingDelete ? (
          <View style={[styles.confirmBox, { borderColor: addOpacity(MyTheme.warning, 0.6) }]}>
            <AppText bold accessibilityLiveRegion="polite">
              {t("Are you sure? All your LifePoints will be lost forever.")}
            </AppText>
            <FormError message={deleteError} />
            <View style={styles.confirmButtons}>
              <AppButton
                title={t("Cancel")}
                variant={"ghost"}
                style={styles.confirmButton}
                disabled={isDeleting}
                onPress={() => {
                  setIsConfirmingDelete(false);
                  setDeleteError(null);
                }}
              />
              <AppButton
                title={t("Delete forever")}
                icon={<Icon name="trash" size={20} color={MyTheme.warning} />}
                variant={"outline"}
                style={styles.confirmButton}
                borderStyle={{ borderWidth: 1, borderColor: MyTheme.warning }}
                textStyle={{ color: MyTheme.text }}
                loading={isDeleting}
                onPress={deleteAccount}
              />
            </View>
          </View>
        ) : (
          <>
            <AppButton
              title={t("Permanently delete account")}
              icon={<Icon name="trash" size={20} color={MyTheme.warning} />}
              onPress={handleDeleteAccount}
              borderStyle={{ borderWidth: 1, borderColor: addOpacity(MyTheme.warning, 0.6) }}
              textStyle={{ color: MyTheme.text }}
              variant={"outline"}
            />
            <FormError message={deleteError} />
          </>
        )}
      </View>
    </ScreenWrapper>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    section: {
      marginBottom: Spacing.xl
    },
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingVertical: Spacing.md
    },
    rowContent: {
      flex: 1
    },
    successText: {
      fontSize: 12,
      marginHorizontal: Spacing.xs
    },
    deleteSection: {
      gap: Spacing.sm
    },
    confirmBox: {
      borderWidth: 1,
      borderRadius: Spacing.borderRadius.md,
      padding: Spacing.md,
      gap: Spacing.md
    },
    confirmButtons: {
      flexDirection: "row",
      gap: Spacing.sm
    },
    confirmButton: {
      flex: 1
    },
    switch: {
      false: theme.muted,
      true: theme.primaryAccent
    }
  });
