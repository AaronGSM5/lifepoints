import { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Switch, View } from "react-native";

import AppPressable from "@/components/ui/AppPressable";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

import { Icon } from "../icons/Icon";
import AppText from "../ui/AppText";
import Separator from "../ui/Separator";

const SettingsRow = memo(({ setting, isLast, onPress, onToggle, value }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("settings");

  const handlePress = () => {
    if (setting.type === "toggle") {
      onToggle?.(!value);
    } else {
      onPress?.(setting);
    }
  };

  return (
    <View style={styles.container}>
      <AppPressable
        feedback="highlight"
        onPress={handlePress}
        style={({ pressed }) => [styles.item, pressed && setting.type !== "info" && { backgroundColor: MyTheme.glass }]}
        disabled={setting.type === "info"}
        accessibilityRole={setting.type === "toggle" ? "switch" : setting.type === "info" ? "text" : "button"}
        accessibilityLabel={setting.value ? `${t(setting.label)}, ${setting.value}` : t(setting.label)}
        accessibilityState={setting.type === "toggle" ? { checked: !!value } : undefined}
      >
        <View style={styles.itemLeft}>
          <Icon name={setting.icon} color={setting.danger ? MyTheme.error : MyTheme.text} />
          <AppText type="title" style={setting.danger ? { color: MyTheme.error } : {}}>
            {t(setting.label)}
          </AppText>
        </View>

        <View style={styles.itemRight}>
          {setting.value && (
            <AppText type="caption" style={styles.valueText}>
              {setting.value}
            </AppText>
          )}

          {setting.type === "toggle" && (
            <Switch
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              value={!!value}
              onValueChange={onToggle}
              trackColor={{ false: MyTheme.surfaceRaised, true: MyTheme.accent }}
              thumbColor={MyTheme.text}
            />
          )}

          {(setting.type === "link" || setting.type === "bottom-sheet") && (
            <Icon name="right" color={MyTheme.textMuted} size={20} />
          )}
        </View>
      </AppPressable>

      {!isLast && <Separator />}
    </View>
  );
});
SettingsRow.displayName = "SettingsRow";

const getStyles = () =>
  StyleSheet.create({
    container: {
      paddingHorizontal: Spacing.md
    },
    item: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: Spacing.sm + 4,
      minHeight: 52
    },
    itemLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12
    },
    itemRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8
    },
    valueText: {
      opacity: 0.7
    }
  });

export default SettingsRow;
