import { memo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppPressable from "@/components/ui/AppPressable";
import AppText from "@/components/ui/AppText";
import { Radius } from "@/constants/Radius";
import { Shadows } from "@/constants/Shadows";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

const AppPopupMenu = memo(({ visible, onClose, items, placement = "bottom", containerStyle }) => {
  const theme = useAppTheme();
  const { t } = useTranslation("common");

  if (!visible) return null;

  const placementStyle =
    placement === "top"
      ? { bottom: "100%", left: 0, marginBottom: Spacing.xs, marginLeft: Spacing.sm }
      : { top: "100%", right: 0, marginTop: Spacing.xs, marginRight: Spacing.sm };

  return (
    <>
      <AppPressable
        feedback="none"
        style={styles.backdrop}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t("close")}
      />

      <View
        style={[
          styles.menuCard,
          { backgroundColor: theme.background, borderColor: theme.border },
          placementStyle,
          containerStyle
        ]}
        accessibilityRole="menu"
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
      >
        {items.map((item) => (
          <AppPressable
            key={item.label}
            feedback="highlight"
            style={[styles.menuItem, item.isDanger && { borderTopWidth: 1, borderTopColor: theme.border }]}
            accessibilityRole="menuitem"
            accessibilityLabel={item.label}
            onPress={() => {
              onClose();
              item.onPress();
            }}
          >
            {item.icon && <Icon name={item.icon} size={18} color={item.color || theme.text} />}
            <AppText type="bodySmall" style={{ color: item.color || theme.text }}>
              {item.label}
            </AppText>
          </AppPressable>
        ))}
      </View>
    </>
  );
});
AppPopupMenu.displayName = "AppPopupMenu";

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 90
  },
  menuCard: {
    position: "absolute",
    borderRadius: Radius.md,
    padding: Spacing.xs,
    boxShadow: Shadows.floating,
    minWidth: 180,
    zIndex: 100,
    borderWidth: 1
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm
  }
});

export default AppPopupMenu;
