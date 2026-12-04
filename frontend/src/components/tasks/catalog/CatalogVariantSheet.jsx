import React, { memo, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AppText from "@/components/ui/AppText";
import BaseBottomSheet from "@/components/ui/BaseBottomSheet";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { padNumber } from "./catalogHelpers";
import { CATALOG_VARIANTS } from "./catalogVariants";

// Bottom Sheet zum Umschalten zwischen den Katalog-Darstellungen
const CatalogVariantSheet = memo(({ visible, activeKey, onSelect, onClose }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");

  return (
    <BaseBottomSheet isVisible={visible} onClose={onClose} title={t("catalogVariants.sheetTitle")}>
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        <AppText type="caption" style={styles.intro}>
          {t("catalogVariants.sheetIntro")}
        </AppText>
        {CATALOG_VARIANTS.map((variant, index) => {
          const isActive = variant.key === activeKey;
          const startsSeries = CATALOG_VARIANTS[index - 1]?.series !== variant.series;
          return (
            <React.Fragment key={variant.key}>
              {startsSeries && (
                <AppText type="caption" bold style={styles.seriesTitle}>
                  {t(`catalogVariants.series${variant.series}`)}
                </AppText>
              )}
              <Pressable
                onPress={() => onSelect(variant.key)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isActive }}
                style={({ pressed }) => [styles.row, isActive && styles.rowActive, pressed && styles.pressed]}
              >
                <AppText type="caption" bold style={[styles.number, isActive && styles.numberActive]}>
                  {padNumber(index + 1)}
                </AppText>
                <View style={[styles.iconBox, isActive && styles.iconBoxActive]}>
                  <Icon name={variant.icon} size={20} color={isActive ? MyTheme.primaryAccentText : MyTheme.text} />
                </View>
                <View style={styles.textBlock}>
                  <AppText bold>{t(`catalogVariants.${variant.key}.name`)}</AppText>
                  <AppText type="caption" numberOfLines={2}>
                    {t(`catalogVariants.${variant.key}.description`)}
                  </AppText>
                </View>
                {isActive && (
                  <Icon name="checkmarkCircle" size={22} color={MyTheme.primaryAccentText} outline={false} />
                )}
              </Pressable>
            </React.Fragment>
          );
        })}
      </ScrollView>
    </BaseBottomSheet>
  );
});
CatalogVariantSheet.displayName = "CatalogVariantSheet";

const getStyles = (theme) =>
  StyleSheet.create({
    list: {
      paddingHorizontal: Spacing.md,
      paddingBottom: Spacing.lg,
      gap: Spacing.sm
    },
    seriesTitle: {
      textTransform: "uppercase",
      letterSpacing: 1.2,
      marginTop: Spacing.sm,
      paddingHorizontal: Spacing.sm
    },
    intro: {
      paddingHorizontal: Spacing.sm,
      marginBottom: Spacing.xs
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: theme.glas,
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    rowActive: {
      borderColor: theme.primaryAccent,
      backgroundColor: addOpacity(theme.primaryAccent, 0.08)
    },
    pressed: {
      opacity: 0.8
    },
    number: {
      width: 22,
      fontVariant: ["tabular-nums"]
    },
    numberActive: {
      color: theme.primaryAccentText
    },
    iconBox: {
      width: 40,
      height: 40,
      borderRadius: Spacing.borderRadius.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.glas
    },
    iconBoxActive: {
      backgroundColor: addOpacity(theme.primaryAccent, 0.15)
    },
    textBlock: {
      flex: 1,
      gap: 2
    }
  });

export default CatalogVariantSheet;
