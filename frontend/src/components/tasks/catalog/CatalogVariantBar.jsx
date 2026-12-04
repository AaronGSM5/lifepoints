import React, { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

import { findVariant } from "./catalogVariants";

// Kopfzeile über jeder Katalog-Variante: Übersicht links, Umschalter rechts
const CatalogVariantBar = memo(({ activeKey, taskCount, categoryCount, onPress }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const variant = findVariant(activeKey);

  return (
    <View style={styles.container}>
      <AppText type="caption" style={styles.summary} numberOfLines={1}>
        {t("catalogVariants.summary", { count: taskCount, categories: categoryCount })}
      </AppText>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={t("catalogVariants.switchLabel")}
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
      >
        <Icon name={variant.icon} size={16} color={MyTheme.primaryAccentText} />
        <AppText type="caption" bold style={styles.pillText}>
          {t(`catalogVariants.${variant.key}.name`)}
        </AppText>
        <Icon name="down" size={16} color={MyTheme.muted} />
      </Pressable>
    </View>
  );
});
CatalogVariantBar.displayName = "CatalogVariantBar";

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
      paddingTop: Spacing.md,
      paddingBottom: Spacing.md
    },
    summary: {
      flexShrink: 1
    },
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: Spacing.borderRadius.full,
      backgroundColor: theme.glas,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    pillText: {
      color: theme.text
    },
    pressed: {
      opacity: 0.75
    }
  });

export default CatalogVariantBar;
