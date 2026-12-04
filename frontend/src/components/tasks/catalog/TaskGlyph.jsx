import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

// Task-Icon auf getönter Fläche in der Farbe der Kategorie; optional mit Ring (z. B. für getrackte Tasks)
const TaskGlyph = memo(({ icon, tone, size = 40, round = false, ringColor, filled = false, style }) => {
  const MyTheme = useAppTheme();
  const radius = round ? size / 2 : Math.round(size * 0.3);
  return (
    <View
      style={[
        styles.base,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: filled ? tone : addOpacity(tone, 0.16),
          borderColor: ringColor ?? addOpacity(tone, 0.4),
          borderWidth: ringColor ? 2 : 1
        },
        style
      ]}
    >
      <Icon name={icon} size={Math.round(size * 0.5)} color={filled ? MyTheme.background : tone} />
    </View>
  );
});
TaskGlyph.displayName = "TaskGlyph";

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center"
  }
});

export default TaskGlyph;
