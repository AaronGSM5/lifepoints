import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone } from "../catalogHelpers";

// 09 · Chip-Wolke: alle Tasks auf einen Blick als Pillen, nach Kategorie.
// Tippen öffnet Details, gedrückt halten legt den Task in „Today“.
const ChipsVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { groups, openTask, track, isTracked } = catalog;

  const listHeader = (
    <View>
      {header}
      <View style={styles.hint}>
        <Icon name="bulb" size={16} color={MyTheme.gold} />
        <AppText type="caption" style={styles.flex}>
          {t("catalogVariants.chipsHint")}
        </AppText>
      </View>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={groups}
      keyExtractor={(item) => item.category}
      ListHeaderComponent={listHeader}
      contentContainerStyle={styles.content}
      renderItem={({ item: group }) => {
        const tone = categoryTone(group.category);
        return (
          <View style={styles.group}>
            <AppText type="caption" bold style={[styles.kicker, { color: tone }]}>
              {t(`categories.${group.category}`, group.category)} · {group.count}
            </AppText>
            <View style={styles.cloud}>
              {group.tasks.map((task) => {
                const tracked = isTracked(task);
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => openTask(task)}
                    onLongPress={() => track(task)}
                    delayLongPress={350}
                    accessibilityRole="button"
                    accessibilityHint={t("catalogVariants.chipsHint")}
                    style={({ pressed }) => [
                      styles.chip,
                      {
                        borderColor: tracked ? MyTheme.primaryAccent : addOpacity(tone, 0.45),
                        backgroundColor: tracked ? addOpacity(MyTheme.primaryAccent, 0.16) : addOpacity(tone, 0.1)
                      },
                      pressed && styles.pressed
                    ]}
                  >
                    <Icon
                      name={tracked ? "checkmark" : task.icon}
                      size={16}
                      color={tracked ? MyTheme.primaryAccentText : tone}
                    />
                    <AppText bold style={styles.chipText}>
                      {t(task.title)}
                    </AppText>
                    <AppText type="caption" style={styles.chipLp}>
                      {task.lifepoints}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>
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
    hint: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      padding: Spacing.sm,
      paddingHorizontal: Spacing.md,
      marginBottom: Spacing.lg,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: addOpacity(theme.gold, 0.08)
    },
    group: {
      marginBottom: Spacing.lg,
      gap: Spacing.sm
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.2
    },
    cloud: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.sm
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.xs + 2,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md - 2,
      borderRadius: Spacing.borderRadius.full,
      borderWidth: 1
    },
    chipText: {
      fontSize: 14,
      lineHeight: 18
    },
    chipLp: {
      fontSize: 12,
      lineHeight: 16,
      color: theme.primaryAccentText
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.7,
      transform: [{ scale: 0.96 }]
    }
  });

export default ChipsVariant;
