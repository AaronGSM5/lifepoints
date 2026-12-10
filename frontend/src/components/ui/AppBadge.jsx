import React, { memo, useMemo } from "react";
import { StyleSheet, View } from "react-native";

import AppPressable from "@/components/ui/AppPressable";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

import AppText from "./AppText";

const AppBadge = memo(
  ({
    label,
    emoji,
    iconNode,
    variant = "glass", // primary, outline, glass
    onPress,
    style,
    textStyle,
    accessibilityLabel
  }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);

    let leftElement = null;

    if (iconNode) {
      leftElement = <View style={[styles.iconContainer, label && { marginRight: Spacing.xs }]}>{iconNode}</View>;
    } else if (emoji) {
      leftElement = (
        <AppText type="bodySmall" style={label && { marginRight: Spacing.xs }}>
          {emoji}
        </AppText>
      );
    }

    const content = (
      <>
        {leftElement}
        {label && (
          <AppText type="caption" bold style={[styles.text, styles[`${variant}Text`], textStyle]}>
            {label}
          </AppText>
        )}
      </>
    );

    if (onPress) {
      return (
        <AppPressable
          onPress={onPress}
          style={[styles.badge, styles[variant], style]}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || label}
        >
          {content}
        </AppPressable>
      );
    }

    return (
      <View style={[styles.badge, styles[variant], style]} accessible accessibilityLabel={accessibilityLabel || label}>
        {content}
      </View>
    );
  }
);
AppBadge.displayName = "AppBadge";

const getStyles = (theme) =>
  StyleSheet.create({
    badge: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      paddingHorizontal: Spacing.sm,
      paddingVertical: 4,
      borderRadius: Radius.full,
      borderWidth: 1,
      borderColor: "transparent"
    },
    iconContainer: {
      justifyContent: "center",
      alignItems: "center"
    },
    text: {
      letterSpacing: 0.5,
      textTransform: "uppercase"
    },

    primary: {
      backgroundColor: theme.accent
    },
    primaryText: {
      color: theme.textOnAccent
    },

    outline: {
      backgroundColor: "transparent",
      borderColor: theme.border
    },
    outlineText: {
      color: theme.textMuted
    },

    glass: {
      backgroundColor: theme.background,
      borderColor: theme.border
    },
    glassText: {
      color: theme.accent
    }
  });

export default AppBadge;
