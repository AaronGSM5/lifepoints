import React, { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet } from "react-native";

import { Icon } from "@/components/icons/Icon";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

// Runder „+“-Knopf: legt den Task in „Today“ ab; ist er schon getrackt, zeigt er einen Haken
const TrackToggle = memo(({ tracked, onPress, size = 36 }) => {
  const MyTheme = useAppTheme();
  const { t } = useTranslation("tasks");
  const styles = useMemo(() => getStyles(MyTheme, size), [MyTheme, size]);

  return (
    <Pressable
      onPress={onPress}
      disabled={tracked}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ disabled: tracked }}
      accessibilityLabel={tracked ? t("catalogVariants.inToday") : t("catalogVariants.addToToday")}
      style={({ pressed }) => [styles.button, tracked && styles.tracked, pressed && styles.pressed]}
    >
      <Icon
        name={tracked ? "checkmark" : "add"}
        size={Math.round(size * 0.55)}
        color={tracked ? MyTheme.primaryAccentText : MyTheme.text}
        outline={false}
      />
    </Pressable>
  );
});
TrackToggle.displayName = "TrackToggle";

const getStyles = (theme, size) =>
  StyleSheet.create({
    button: {
      width: size,
      height: size,
      borderRadius: size / 2,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.glas,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    tracked: {
      backgroundColor: addOpacity(theme.primaryAccent, 0.15),
      borderColor: addOpacity(theme.primaryAccent, 0.5)
    },
    pressed: {
      opacity: 0.7,
      transform: [{ scale: 0.94 }]
    }
  });

export default TrackToggle;
