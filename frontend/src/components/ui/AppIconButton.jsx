import React, { memo } from "react";
import { Platform, Pressable, StyleSheet } from "react-native";

import { Icon } from "@/components/icons/Icon";
import { Press } from "@/constants/Motion";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

const AppIconButton = memo(
  React.forwardRef(
    (
      {
        icon,
        iconSize,
        outline = true,
        onPress,
        style,
        color,
        withBackground = false,
        accessibilityLabel,
        disabled = false,
        ...rest
      },
      ref
    ) => {
      const MyTheme = useAppTheme();

      // Icon-Buttons haben keinen sichtbaren Text: ohne Label liest der Screenreader nur den Icon-Namen vor
      if (__DEV__ && !accessibilityLabel) {
        console.warn(`AppIconButton "${icon}" hat kein accessibilityLabel.`);
      }

      return (
        <Pressable
          ref={ref}
          onPress={onPress}
          disabled={disabled}
          hitSlop={15}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          android_ripple={{ color: addOpacity(MyTheme.textMuted, 0.2), borderless: true }}
          style={({ pressed }) => [
            styles.button,
            withBackground && {
              backgroundColor: MyTheme.overlay,
              borderRadius: Radius.full,
              padding: Spacing.sm
            },
            // Android zeigt den Ripple, die anderen Plattformen dunkeln ab
            pressed && Platform.OS !== "android" && { opacity: Press.opacity },
            disabled && { opacity: Press.disabledOpacity },
            style
          ]}
          {...rest}
        >
          <Icon name={icon} color={color || MyTheme.text} size={iconSize} outline={outline} />
        </Pressable>
      );
    }
  )
);
AppIconButton.displayName = "AppIconButton";

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center"
  }
});

export default AppIconButton;
