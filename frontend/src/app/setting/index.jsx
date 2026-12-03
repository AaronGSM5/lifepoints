import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";

import { authClient } from "@/api/client/authClient";
import { profileKeys } from "@/api/profile/profileOptions";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import SettingsRow from "@/components/settings/SettingsRow";
import AppText from "@/components/ui/AppText";
import BaseCard from "@/components/ui/BaseCard";
import ScreenTitle from "@/components/ui/ScreenTitle";
import { settingsSections } from "@/constants/SettingsConfig";
import { Spacing } from "@/constants/Spacing";
import useStore from "@/store/useStore";

export default function SettingsScreen() {
  const { t } = useTranslation("settings");
  const logout = useStore((state) => state.logout);
  const clearProfileIdentity = useStore((state) => state.clearProfileIdentity);
  const queryClient = useQueryClient();
  const router = useRouter();

  const handleLogout = useCallback(async () => {
    try {
      await authClient.signOut();
    } catch (error) {
      console.warn("Logout Fehler: ", error.message);
    } finally {
      // Profil des alten Kontos verwerfen, damit die nächste Session GET /me frisch lädt
      queryClient.removeQueries({ queryKey: profileKeys.me });
      clearProfileIdentity();
      logout();
      router.replace("/auth/login");
    }
  }, [clearProfileIdentity, logout, queryClient, router]);

  const executeAction = useCallback(
    (actionName) => {
      if (actionName === "logout") {
        handleLogout();
      }
    },
    [handleLogout]
  );

  const handlePress = useCallback(
    (item) => {
      switch (item.type) {
        case "link":
          if (item.route) router.push(item.route);
          break;
        case "action":
          executeAction(item.actionName);
          break;
        case "toggle":
        case "info":
          break;
        default:
          console.warn(`No handler defined for type: ${item.type}`);
      }
    },
    [router, executeAction]
  );

  return (
    <ScreenWrapper variant="stack">
      <ScreenTitle title={t("Settings")} />
      {settingsSections.map((cat) => (
        <View key={cat.title} style={styles.section}>
          <AppText type="caption" style={styles.sectionHeader}>
            {t(cat.title).toUpperCase()}
          </AppText>

          <BaseCard padding={0}>
            {cat.data.map((setting, index) => (
              <SettingsRow
                key={setting.id}
                setting={setting}
                isLast={index === cat.data.length - 1}
                onPress={handlePress}
              />
            ))}
          </BaseCard>
        </View>
      ))}
      <View>
        <AppText type="caption" style={{ textAlign: "center" }}>
          Lifepoints App Version 1.0.0
        </AppText>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: Spacing.md
  },
  sectionHeader: {
    marginLeft: Spacing.xs,
    marginBottom: Spacing.xs
  }
});
