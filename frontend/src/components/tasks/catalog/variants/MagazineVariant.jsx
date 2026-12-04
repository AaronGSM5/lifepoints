import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import LpPoints from "@/components/ui/LpPoints";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone, padNumber, primaryCategory, sortByCategory } from "../catalogHelpers";
import TrackToggle from "../TrackToggle";

// 10 · Magazin: redaktionelle Liste mit großen Nummern, Kategorie als Dachzeile und voller Beschreibung.
// Der erste Eintrag ist die „Titelgeschichte“.
const MagazineVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked, completionCount } = catalog;
  const ordered = useMemo(() => sortByCategory(tasks), [tasks]);

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={ordered}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={header}
      contentContainerStyle={styles.content}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      renderItem={({ item, index }) => {
        const category = primaryCategory(item);
        const tone = categoryTone(category);
        const isCover = index === 0;
        const count = completionCount(item);
        return (
          <Pressable
            onPress={() => openTask(item)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.article, isCover && styles.cover, pressed && styles.pressed]}
          >
            <View style={styles.numberColumn}>
              <AppText style={[styles.number, isCover && styles.coverNumber, { color: addOpacity(tone, 0.85) }]}>
                {padNumber(index + 1)}
              </AppText>
            </View>
            <View style={styles.body}>
              <View style={styles.kickerRow}>
                <Icon name={item.icon} size={14} color={tone} />
                <AppText type="caption" bold style={[styles.kicker, { color: tone }]}>
                  {t(`categories.${category}`, category)}
                </AppText>
              </View>
              <AppText type={isCover ? "h1" : "h2"} style={isCover && styles.coverTitle}>
                {t(item.title)}
              </AppText>
              <AppText style={styles.lead}>{t(item.description)}</AppText>
              <View style={styles.footer}>
                <LpPoints points={item.lifepoints} size="xs" />
                {item.inputUnit && (
                  <AppText type="caption">· {t("catalogVariants.counts", { unit: t(item.inputUnit) })}</AppText>
                )}
                {count > 0 && <AppText type="caption">· {t("catalogVariants.timesDone", { count })}</AppText>}
                <View style={styles.flex} />
                <TrackToggle tracked={isTracked(item)} onPress={() => track(item)} size={32} />
              </View>
            </View>
          </Pressable>
        );
      }}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    content: {
      paddingHorizontal: Spacing.md
    },
    separator: {
      height: 1,
      backgroundColor: theme.separator,
      marginVertical: Spacing.lg
    },
    article: {
      flexDirection: "row",
      gap: Spacing.md
    },
    cover: {
      padding: Spacing.lg,
      paddingLeft: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.8),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    numberColumn: {
      minWidth: 44
    },
    number: {
      fontFamily: "Inter-Bold",
      fontSize: 30,
      lineHeight: 34,
      fontVariant: ["tabular-nums"]
    },
    coverNumber: {
      fontSize: 40,
      lineHeight: 44
    },
    body: {
      flex: 1,
      gap: Spacing.xs
    },
    kickerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.4,
      fontSize: 11
    },
    coverTitle: {
      fontSize: 28,
      lineHeight: 34
    },
    lead: {
      color: theme.muted,
      lineHeight: 23
    },
    footer: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs,
      marginTop: Spacing.sm
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.8
    }
  });

export default MagazineVariant;
