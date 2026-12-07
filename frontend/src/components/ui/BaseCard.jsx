import React, { memo, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Press } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { Shadows } from "@/constants/Shadows";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

const BaseCard = memo(({ children, onPress, style, padding = Spacing.md, disabled = false, isSelected = false }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const containerStyle = [styles.card, { padding }, isSelected && styles.selected, disabled && styles.disabled, style];

  if (onPress) {
    return (
      <Pressable
        disabled={disabled}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        style={({ pressed }) => [containerStyle, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={containerStyle}>{children}</View>;
});
BaseCard.displayName = "BaseCard";

const getStyles = (theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: addOpacity(theme.surface, 0.6),
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: addOpacity(theme.surfaceRaised, 0.7),
      overflow: "hidden",
      boxShadow: Shadows.card
    },
    selected: {
      borderColor: theme.accent,
      backgroundColor: addOpacity(theme.accent, 0.1)
    },
    pressed: {
      opacity: Press.cardOpacity,
      transform: [{ scale: Press.scaleCard }]
    },
    disabled: {
      opacity: Press.disabledCardOpacity
    }
  });

export default BaseCard;
