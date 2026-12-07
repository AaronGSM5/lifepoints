import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Modal, StyleSheet, View } from "react-native";

import AppPressable from "@/components/ui/AppPressable";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const AppModal = memo(({ visible, onClose, children, contentStyle }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("common");
  const reduceMotion = useReducedMotion();

  return (
    <Modal visible={visible} transparent animationType={reduceMotion ? "none" : "fade"} onRequestClose={onClose}>
      <View style={styles.modalBackground}>
        {/* Backdrop als eigenes Element neben dem Inhalt, damit der Inhalt für Screenreader erreichbar bleibt. */}
        <AppPressable
          feedback="none"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t("close")}
        />
        <View style={[styles.modalContent, contentStyle]} accessibilityViewIsModal onAccessibilityEscape={onClose}>
          {children}
        </View>
      </View>
    </Modal>
  );
});
AppModal.displayName = "AppModal";

const getStyles = (theme) =>
  StyleSheet.create({
    modalBackground: {
      flex: 1,
      backgroundColor: theme.scrim,
      justifyContent: "center",
      alignItems: "center"
    },
    modalContent: {
      backgroundColor: theme.background,
      padding: Spacing.md,
      borderRadius: Radius.lg,
      width: "80%",
      maxWidth: 340,
      alignItems: "center"
    }
  });

export default AppModal;
