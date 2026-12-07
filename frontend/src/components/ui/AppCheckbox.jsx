import React, { memo, useMemo } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import { Radius } from "@/constants/Radius";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

const AppCheckbox = memo(({ checked, onPress, borderColor, size = 24, style }) => {
  const MyTheme = useAppTheme();
  borderColor = borderColor || MyTheme.textMuted;
  const styles = useMemo(() => getStyles(MyTheme, size), [MyTheme, size]);
  const resolvedBorderColor = borderColor || MyTheme.textMuted;

  const content = (
    <View
      style={[
        styles.checkbox,
        checked ? styles.checked : [styles.unchecked, { borderColor: resolvedBorderColor }],
        style
      ]}
    >
      {checked && <Icon name="checkmark" size={size * 0.65} color={MyTheme.accent} />}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return (
    <View accessibilityRole="checkbox" accessibilityState={{ checked }}>
      {content}
    </View>
  );
});

AppCheckbox.displayName = "AppCheckbox";

const getStyles = (theme, size) => {
  return StyleSheet.create({
    checkbox: {
      width: size,
      height: size,
      borderRadius: Radius.sm,
      borderWidth: 2,
      justifyContent: "center",
      alignItems: "center"
    },
    unchecked: {
      backgroundColor: "transparent"
    },
    checked: {
      borderColor: theme.accent,
      backgroundColor: addOpacity(theme.accent, 0.1)
    }
  });
};

export default AppCheckbox;
