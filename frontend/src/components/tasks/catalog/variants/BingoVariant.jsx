import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { bingoLines, buildBingoBoard, categoryTone, primaryCategory, shuffleForDay } from "../catalogHelpers";

const SIZE = 4;

// 16 · Bingo: eine 4×4-Karte aus den Tasks, jeden Tag neu gemischt. Erledigte Felder werden markiert;
// eine volle Reihe, Spalte oder Diagonale ist ein Bingo und leuchtet gold.
const BingoVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, completionCount, isTracked } = catalog;

  const cells = useMemo(() => buildBingoBoard(shuffleForDay(tasks), SIZE), [tasks]);
  const isDone = (task) => completionCount(task) > 0;
  const lines = bingoLines(cells, isDone, SIZE);
  const winning = new Set(lines.flat());
  const doneCount = cells.filter((cell) => cell.type === "joker" || isDone(cell.task)).length;

  const card = (
    <View style={styles.wrapper}>
      <View style={styles.scoreRow}>
        <View style={styles.score}>
          <AppText type="h1" style={{ color: lines.length ? MyTheme.gold : MyTheme.text }}>
            {lines.length}
          </AppText>
          <AppText type="caption">{t("catalogVariants.bingoCount")}</AppText>
        </View>
        <View style={styles.score}>
          <AppText type="h1">
            {doneCount}/{cells.length}
          </AppText>
          <AppText type="caption">{t("catalogVariants.bingoFields")}</AppText>
        </View>
      </View>

      <View style={styles.board}>
        <View style={styles.letters}>
          {["B", "I", "N", "G"].map((letter) => (
            <AppText key={letter} type="title" style={styles.letter}>
              {letter}
            </AppText>
          ))}
        </View>
        <View style={styles.grid}>
          {cells.map((cell, index) => {
            const inLine = winning.has(index);
            if (cell.type === "joker") {
              return (
                <View key={`joker_${index}`} style={[styles.cell, styles.joker, inLine && styles.win]}>
                  <Icon name="star" size={22} color={MyTheme.gold} outline={false} />
                  <AppText type="caption" bold style={{ color: MyTheme.gold }}>
                    {t("catalogVariants.bingoJoker")}
                  </AppText>
                </View>
              );
            }
            const { task } = cell;
            const tone = categoryTone(primaryCategory(task));
            const done = isDone(task);
            return (
              <Pressable
                key={task.id}
                onPress={() => openTask(task)}
                accessibilityRole="button"
                accessibilityLabel={t(task.title)}
                accessibilityState={{ checked: done }}
                style={({ pressed }) => [
                  styles.cell,
                  { borderColor: addOpacity(tone, done ? 0.9 : 0.3) },
                  done && { backgroundColor: addOpacity(tone, 0.22) },
                  isTracked(task) && !done && styles.tracked,
                  inLine && styles.win,
                  pressed && styles.pressed
                ]}
              >
                <Icon name={task.icon} size={20} color={tone} />
                <AppText type="caption" bold numberOfLines={2} style={styles.cellText}>
                  {t(task.title)}
                </AppText>
                {done && (
                  <View style={[styles.stamp, { borderColor: tone }]}>
                    <Icon name="checkmark" size={14} color={tone} outline={false} />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
      <AppText type="caption" style={styles.center}>
        {t("catalogVariants.bingoHint")}
      </AppText>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "bingo" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => card}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md
    },
    scoreRow: {
      flexDirection: "row",
      gap: Spacing.md
    },
    score: {
      flex: 1,
      alignItems: "center",
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.7),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    board: {
      padding: Spacing.sm,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: theme.primary,
      borderWidth: 1,
      borderColor: addOpacity(theme.gold, 0.35),
      gap: Spacing.sm
    },
    letters: {
      flexDirection: "row"
    },
    letter: {
      flex: 1,
      textAlign: "center",
      color: theme.gold,
      letterSpacing: 2
    },
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      rowGap: Spacing.sm
    },
    cell: {
      width: "23.5%",
      aspectRatio: 0.8,
      padding: Spacing.xs + 2,
      borderRadius: Spacing.borderRadius.md,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: Spacing.xs,
      backgroundColor: theme.glas
    },
    cellText: {
      color: theme.text,
      textAlign: "center",
      fontSize: 11,
      lineHeight: 14
    },
    joker: {
      borderColor: addOpacity(theme.gold, 0.6),
      backgroundColor: addOpacity(theme.gold, 0.1)
    },
    tracked: {
      borderStyle: "dashed",
      borderColor: theme.primaryAccent
    },
    win: {
      borderColor: theme.gold,
      borderWidth: 2,
      boxShadow: "0px 0px 12px rgba(255, 215, 0, 0.35)"
    },
    stamp: {
      position: "absolute",
      top: 4,
      right: 4,
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center"
    },
    center: {
      textAlign: "center"
    },
    pressed: {
      opacity: 0.75
    }
  });

export default BingoVariant;
