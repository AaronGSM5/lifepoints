import { memo, useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, Platform, StyleSheet } from "react-native";

import AppPressable from "@/components/ui/AppPressable";
import { Duration } from "@/constants/Motion";
import { useAppTheme } from "@/hooks/useAppTheme";
import { useReducedMotion } from "@/hooks/useReducedMotion";

import { Icon } from "../icons/Icon";

const NavbarItem = memo(({ route, isFocused, onPress }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const [scale] = useState(() => new Animated.Value(1));
  const { t } = useTranslation("common");
  const reduceMotion = useReducedMotion();

  const activeColor = MyTheme.accent;
  const inactiveColor = MyTheme.text;

  const animatePop = useCallback(() => {
    if (reduceMotion) return;
    Animated.timing(scale, { toValue: 1.15, duration: Duration.fast, useNativeDriver: Platform.OS !== "web" }).start(
      () => {
        Animated.timing(scale, { toValue: 1, duration: Duration.fast, useNativeDriver: Platform.OS !== "web" }).start();
      }
    );
  }, [scale, reduceMotion]);

  const handlePress = useCallback(() => {
    onPress();
    animatePop();
  }, [animatePop, onPress]);

  const label = t(`tab_${route.name}`, { defaultValue: route.name });

  return (
    <AppPressable
      feedback="none"
      onPress={handlePress}
      style={styles.tabButton}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: isFocused }}
      testID={`tab-${route.name}`}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Icon
          name={route.name || "help"}
          size={26}
          color={isFocused ? activeColor : inactiveColor}
          outline={!isFocused}
        />
      </Animated.View>
    </AppPressable>
  );
});
NavbarItem.displayName = "NavbarItem";

const getStyles = () =>
  StyleSheet.create({
    tabButton: {
      flex: 1,
      height: "100%",
      alignItems: "center",
      justifyContent: "center"
    }
  });

export default NavbarItem;
