import React, { memo, useCallback, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, View } from "react-native";

import { router } from "expo-router";

import { Icon } from "@/components/icons/Icon";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import ScreenWrapper from "./layout/ScreenWrapper";

export const ErrorFallback = memo(({ error, resetError }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("common");

  useEffect(() => {
    triggerHaptic("error");
    if (!__DEV__) {
      console.error("Production Error Captured:", error);
    }
  }, [error]);

  const handleReload = useCallback(() => {
    triggerHaptic();
    if (resetError) resetError();
    router.replace("/home");
  }, [resetError]);

  const handleSupport = useCallback(() => {
    triggerHaptic();
    console.log("Support kontaktieren");
  }, []);

  return (
    <ScreenWrapper variant="plain" scrollable={false}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.iconWrapper}>
          <Icon name="infoCircle" size={72} color={MyTheme.error} />
        </View>

        <AppText type="h2" style={styles.title} bold>
          {t("Oops, that didn't go as planned.")}
        </AppText>

        <AppText type="bodySmall" style={styles.description}>
          {t(
            "An unexpected error occurred. Don't worry, your progress in LifePoints is safely stored."
          )}
        </AppText>

        {__DEV__ && error && (
          <View style={styles.errorBox}>
            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={true}>
              <AppText bold type="caption" style={styles.errorText}>
                {error.message || error.toString() || "Unknown error"}
              </AppText>
            </ScrollView>
          </View>
        )}

        <View style={styles.buttonGroup}>
          <AppButton title={t("Reload app")} onPress={handleReload} />
          <AppButton title={t("Contact support")} onPress={handleSupport} variant="outline" />
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
});

ErrorFallback.displayName = "ErrorFallback";

const getStyles = (theme) =>
  StyleSheet.create({
    scrollContainer: {
      flexGrow: 1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: Spacing.xl,
      paddingVertical: Spacing.xl
    },
    iconWrapper: {
      marginBottom: Spacing.lg,
      padding: Spacing.md,
      borderRadius: Radius.full,
      backgroundColor: theme.border
    },
    title: {
      textAlign: "center",
      marginBottom: Spacing.sm
    },
    description: {
      color: theme.textMuted,
      textAlign: "center",
      marginBottom: Spacing.xl
    },
    errorBox: {
      backgroundColor: theme.border,
      padding: Spacing.md,
      borderRadius: Radius.md,
      maxHeight: 200,
      width: "100%",
      marginBottom: Spacing.xl,
      borderWidth: 1,
      borderColor: addOpacity(theme.error, 0.5)
    },
    errorText: {
      color: theme.error
    },
    buttonGroup: {
      width: "100%",
      gap: Spacing.md
    }
  });
