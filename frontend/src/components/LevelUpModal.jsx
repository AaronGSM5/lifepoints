import React, { memo, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Modal, StyleSheet, View } from "react-native";

import LottieView from "lottie-react-native";

import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { announce } from "@/utils/a11yHelpers";

// Feier beim Levelaufstieg: nur Titel, neues Level und „Weiter“ (gerendert von LevelUpHost)
const LevelUpModal = memo(({ visible, level, onTransitionEnd }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("common");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (visible) announce(t("Level reached", { level }));
  }, [visible, level, t]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? "none" : "fade"}
      onRequestClose={onTransitionEnd}
    >
      <View style={styles.overlay}>
        {!reduceMotion && (
          <LottieView
            source={{ uri: "https://assets9.lottiefiles.com/packages/lf20_u4yrau.json" }}
            autoPlay
            loop={false}
            pointerEvents="none"
            style={styles.lottie}
            accessible={false}
            importantForAccessibility="no-hide-descendants"
          />
        )}

        <View style={styles.card} accessibilityViewIsModal>
          <AppText type="display" style={styles.title}>
            LEVEL UP!
          </AppText>
          <View style={styles.badge}>
            <AppText type="display" accessibilityRole="text" style={styles.badgeText}>
              {level}
            </AppText>
          </View>
          <AppButton title={t("Continue")} variant="outline" onPress={onTransitionEnd} fullWidth />
        </View>
      </View>
    </Modal>
  );
});
LevelUpModal.displayName = "LevelUpModal";

const getStyles = (theme) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: theme.scrimStrong,
      justifyContent: "center",
      alignItems: "center"
    },
    lottie: {
      ...StyleSheet.absoluteFillObject
    },
    card: {
      width: "80%",
      maxWidth: 400,
      backgroundColor: theme.surface,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      alignItems: "center",
      gap: Spacing.lg,
      borderWidth: 2,
      borderColor: theme.surfaceRaised
    },
    title: {
      color: theme.accent
    },
    badge: {
      width: 100,
      height: 100,
      borderRadius: Radius.full,
      backgroundColor: theme.accent,
      justifyContent: "center",
      alignItems: "center"
    },
    badgeText: {
      color: theme.textOnAccent
    }
  });

export default LevelUpModal;
