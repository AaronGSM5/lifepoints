import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, StyleSheet, Switch, View } from "react-native";

import { router } from "expo-router";

import { authClient, authErrorKey } from "@/api/client/authClient";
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
import useStore from "@/store/useStore";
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

  // Passwort ändern über better-auth; andere Geräte werden dabei abgemeldet
  const handlePasswordChange = useCallback(async () => {
    setIsSaving(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: passwords.current,
        newPassword: passwords.new,
        revokeOtherSessions: true
      });
      if (error) {
        Alert.alert(t("Error"), t(`auth:${authErrorKey(error)}`));
        return;
      }
      setPasswords({ current: "", new: "", confirm: "" });
      Alert.alert("Erfolg", "Dein Passwort wurde erfolgreich aktualisiert.");
    } finally {
      setIsSaving(false);
    }
  }, [passwords, t]);

  const deleteAccount = useCallback(async () => {
    const { error } = await authClient.deleteUser({ password: passwords.current });
    if (error) {
      Alert.alert(t("Error"), t(`auth:${authErrorKey(error)}`));
      return;
    }
    useStore.getState().logout();
    router.replace("/auth/login");
  }, [passwords, t]);

  // Zur Sicherheit verlangt better-auth beim Löschen das aktuelle Passwort
  const handleDeleteAccount = useCallback(() => {
    if (!passwords.current) {
      Alert.alert("Konto löschen", "Bitte gib oben dein aktuelles Passwort ein, um dein Konto zu löschen.");
      return;
    }
    Alert.alert("Konto löschen", "Bist du sicher? Alle deine LifePoints gehen unwiderruflich verloren.", [
      { text: "Abbrechen", style: "cancel" },
      { text: "Löschen", style: "destructive", onPress: deleteAccount }
    ]);
  }, [passwords, deleteAccount]);

  return (
    <ScreenWrapper variant="stack">
      <ScreenTitle title={t("Security & Login")} subtitle={t("Manage your password and how you sign in.")} />
      <SettingsSection title={t("Change Password")}>
        <AppInput
          label={t("Current Password")}
          placeholder="••••••••"
          secureTextEntry
          value={passwords.current}
          onChangeText={(txt) => setPasswords({ ...passwords, current: txt })}
        />
        <View style={{ height: Spacing.md }} />
        <AppInput
          label={t("New Password")}
          placeholder="••••••••"
          secureTextEntry
          value={passwords.new}
          onChangeText={(txt) => setPasswords({ ...passwords, new: txt })}
        />
        <View style={{ height: Spacing.md }} />
        <AppInput
          label={t("Confirm Password")}
          placeholder="••••••••"
          secureTextEntry
          value={passwords.confirm}
          onChangeText={(txt) => setPasswords({ ...passwords, confirm: txt })}
        />
        <AppButton
          title={t("Update Password")}
          onPress={handlePasswordChange}
          style={{ marginTop: Spacing.lg }}
          disabled={!passwords.current || !passwords.new || passwords.new !== passwords.confirm || isSaving}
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

      <View style={styles.section}>
        <AppButton
          title={t("Permanently delete account")}
          icon={<Icon name="trash" size={20} color={MyTheme.warning} />}
          onPress={handleDeleteAccount}
          borderStyle={{ borderWidth: 1, borderColor: addOpacity(MyTheme.warning, 0.6) }}
          textStyle={{ color: MyTheme.text }}
          variant={"outline"}
        />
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
    switch: {
      false: theme.muted,
      true: theme.primaryAccent
    }
  });
