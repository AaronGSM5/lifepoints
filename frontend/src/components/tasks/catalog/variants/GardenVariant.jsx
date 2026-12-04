import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone, plantStage } from "../catalogHelpers";

const SOIL = "#3b2a20";
const STEM = "rgb(47, 196, 146)";
// Je Wachstumsstufe: Stiel-Höhe, Icon und Icon-Größe
const STAGES = [
  { stem: 0, icon: null, size: 0 },
  { stem: 10, icon: "leaf", size: 18 },
  { stem: 24, icon: "leaf", size: 26 },
  { stem: 34, icon: "flower", size: 32 }
];

// 29 · Garten: Jede Kategorie ist ein Beet, jeder Task eine Pflanze. Wer einen Task erledigt, gießt sie:
// aus dem Samen wird ein Keimling, eine Knospe und ab fünf Erledigungen eine Blüte in Kategorie-Farbe.
const GardenVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, groups, openTask, isTracked, completionCount } = catalog;

  const tally = useMemo(() => {
    const counts = [0, 0, 0, 0];
    tasks.forEach((task) => {
      counts[plantStage(completionCount(task))] += 1;
    });
    return counts;
  }, [tasks, completionCount]);

  const summary = (
    <View style={styles.summary}>
      {[3, 2, 1, 0].map((stage) => (
        <View key={stage} style={styles.summaryItem}>
          <AppText type="h2">{tally[stage]}</AppText>
          <AppText type="caption">{t(`catalogVariants.gardenStages.${stage}`)}</AppText>
        </View>
      ))}
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={groups}
      keyExtractor={(item) => item.category}
      ListHeaderComponent={
        <>
          {header}
          {summary}
          <AppText type="caption" style={styles.hint}>
            {t("catalogVariants.gardenHint")}
          </AppText>
        </>
      }
      contentContainerStyle={styles.content}
      renderItem={({ item: group }) => {
        const tone = categoryTone(group.category);
        return (
          <View style={styles.bed}>
            <View style={styles.sign}>
              <View style={[styles.signDot, { backgroundColor: tone }]} />
              <AppText type="caption" bold style={styles.signText}>
                {t(`categories.${group.category}`, group.category)}
              </AppText>
            </View>
            <View style={styles.plants}>
              {group.tasks.map((task) => {
                const count = completionCount(task);
                const stage = STAGES[plantStage(count)];
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => openTask(task)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t(task.title)}, ${t(`catalogVariants.gardenStages.${plantStage(count)}`)}`}
                    style={({ pressed }) => [styles.plant, pressed && styles.pressed]}
                  >
                    <View style={styles.sky}>
                      {isTracked(task) && (
                        <Icon name="water" size={14} color={MyTheme.primaryAccentText} style={styles.drop} />
                      )}
                      {stage.icon && (
                        <Icon
                          name={stage.icon}
                          size={stage.size}
                          color={plantStage(count) === 3 ? tone : STEM}
                          outline={plantStage(count) < 3}
                        />
                      )}
                      <View style={[styles.stem, { height: stage.stem }]} />
                    </View>
                    <View style={styles.soil}>
                      {plantStage(count) === 0 && <View style={styles.seed} />}
                      {count > 0 && (
                        <AppText type="caption" bold style={styles.count}>
                          {count}×
                        </AppText>
                      )}
                    </View>
                    <AppText type="caption" numberOfLines={2} style={styles.label}>
                      {t(task.title)}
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
      paddingHorizontal: Spacing.md,
      gap: Spacing.lg
    },
    summary: {
      flexDirection: "row",
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(STEM, 0.08),
      borderWidth: 1,
      borderColor: addOpacity(STEM, 0.3)
    },
    summaryItem: {
      flex: 1,
      alignItems: "center"
    },
    hint: {
      marginTop: Spacing.sm,
      marginBottom: Spacing.xs
    },
    bed: {
      gap: Spacing.sm
    },
    sign: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      gap: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 2,
      borderRadius: 4,
      backgroundColor: addOpacity(SOIL, 0.9)
    },
    signDot: {
      width: 8,
      height: 8,
      borderRadius: 4
    },
    signText: {
      color: "#f3e7d3"
    },
    plants: {
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: Spacing.md
    },
    plant: {
      width: "25%",
      alignItems: "center"
    },
    sky: {
      height: 72,
      justifyContent: "flex-end",
      alignItems: "center"
    },
    drop: {
      position: "absolute",
      top: 0,
      right: 8
    },
    stem: {
      width: 3,
      borderRadius: 2,
      backgroundColor: STEM
    },
    soil: {
      width: "86%",
      height: 18,
      borderRadius: 9,
      backgroundColor: SOIL,
      alignItems: "center",
      justifyContent: "center"
    },
    seed: {
      width: 8,
      height: 6,
      borderRadius: 3,
      backgroundColor: "#c79a6b"
    },
    count: {
      color: "#f3e7d3",
      fontSize: 10
    },
    label: {
      color: theme.text,
      textAlign: "center",
      marginTop: Spacing.xs,
      fontSize: 11,
      lineHeight: 14,
      paddingHorizontal: 2
    },
    pressed: {
      opacity: 0.7
    }
  });

export default GardenVariant;
