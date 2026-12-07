import React, { memo, useMemo } from "react";
import { StyleSheet, View } from "react-native";

import AppPressable from "@/components/ui/AppPressable";
import { useAppTheme } from "@/hooks/useAppTheme";

import AppText from "./AppText";
import LpLogo from "./LpLogo";

const formatPoints = (points) => {
  return Number(points).toLocaleString("de-DE");
};

const SIZE_CONFIG = {
  xs: { iconSize: 24, textType: "caption" },
  small: { iconSize: 34, textType: "body" },
  large: { iconSize: 48, textType: "h2" },
  medium: { iconSize: 40, textType: "body" }
};

const LpPoints = memo(
  ({
    points = 0,
    onPress,
    size = "medium", // 'xs', 'small', 'medium', 'large'
    style
  }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);

    const { iconSize, textType } = SIZE_CONFIG[size] || SIZE_CONFIG.medium;

    const content = (
      <View style={styles.badge}>
        <AppText type={textType} bold style={styles.textStyle}>
          {formatPoints(points)}
        </AppText>
        <LpLogo width={iconSize} height={iconSize} />
      </View>
    );

    if (onPress) {
      return (
        <AppPressable
          onPress={onPress}
          style={style}
          accessibilityRole="button"
          accessibilityState={{ disabled: false }}
        >
          {content}
        </AppPressable>
      );
    }

    return <View style={style}>{content}</View>;
  }
);
LpPoints.displayName = "LpPoints";

const getStyles = (theme) =>
  StyleSheet.create({
    badge: {
      flexDirection: "row",
      alignItems: "center"
    },
    textStyle: {
      letterSpacing: 0.5,
      color: theme.accent
    }
  });

export default LpPoints;
