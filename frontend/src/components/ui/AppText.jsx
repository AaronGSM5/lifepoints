import { memo, useMemo } from "react";
import { Animated, Text } from "react-native";

import AppPressable from "@/components/ui/AppPressable";
import { FontFamily, Typography } from "@/constants/Typography";
import { useAppTheme } from "@/hooks/useAppTheme";

const AppText = memo(
  ({ children, type = "body", bold = false, animated = false, style, onPress, disabled = false, ...props }) => {
    const MyTheme = useAppTheme();
    const fontStyle = useMemo(() => {
      const scale = Typography[type];
      if (!scale && __DEV__) {
        console.warn(`AppText: unbekannter type "${type}", nutze "body".`);
      }

      return {
        ...(scale ?? Typography.body),
        ...(bold && { fontFamily: FontFamily.bold }),
        color: type === "caption" || disabled ? MyTheme.textMuted : MyTheme.text
      };
    }, [MyTheme.textMuted, MyTheme.text, type, bold, disabled]);

    const TextComponent = animated ? Animated.Text : Text;

    const isHeading = type === "display" || type === "h1" || type === "h2" || type === "title";

    const content = (
      <TextComponent
        style={[fontStyle, style]}
        accessibilityRole={!onPress && isHeading ? "header" : undefined}
        {...props}
      >
        {children}
      </TextComponent>
    );

    if (onPress) {
      return (
        <AppPressable
          onPress={onPress}
          disabled={disabled}
          hitSlop={15}
          accessibilityRole={props.accessibilityRole || "link"}
          accessibilityState={{ disabled }}
        >
          {content}
        </AppPressable>
      );
    }

    return content;
  }
);
AppText.displayName = "AppText";

export default AppText;
