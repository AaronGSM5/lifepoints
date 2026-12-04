import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppButton from "@/components/ui/AppButton";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";
import { triggerHaptic } from "@/utils/haptics";

import { categoryTone, primaryCategory, sumLp, sumMinutes } from "../catalogHelpers";

const PAPER = "#fbfaf5";
const INK = "#1b2335";
const TEETH = 18;

// 24 · Kassenbon: Tasks aus dem Regal antippen, sie landen als Posten auf dem Bon. Unten stehen Summe LP
// und Zeit; „Einlösen“ legt alle Posten in Today. Ein Posten verschwindet beim Antippen wieder.
const ReceiptVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, openTask, track, isTracked } = catalog;
  const [ids, setIds] = useState([]);
  const items = useMemo(() => ids.map((id) => tasks.find((task) => task.id === id)).filter(Boolean), [ids, tasks]);

  const toggle = useCallback((task) => {
    triggerHaptic();
    setIds((prev) => (prev.includes(task.id) ? prev.filter((id) => id !== task.id) : [...prev, task.id]));
  }, []);

  const redeem = () => {
    items.forEach((task) => track(task));
    setIds([]);
  };

  const shelf = (
    <View style={styles.shelf}>
      {tasks.map((task) => {
        const tone = categoryTone(primaryCategory(task));
        const inCart = ids.includes(task.id);
        return (
          <Pressable
            key={task.id}
            onPress={() => toggle(task)}
            onLongPress={() => openTask(task)}
            accessibilityRole="button"
            accessibilityLabel={t(task.title)}
            accessibilityState={{ selected: inCart }}
            style={({ pressed }) => [
              styles.item,
              { borderColor: inCart ? tone : MyTheme.inputBorder },
              inCart && { backgroundColor: addOpacity(tone, 0.14) },
              pressed && styles.pressed
            ]}
          >
            <Icon name={task.icon} size={22} color={tone} />
            <AppText type="caption" bold numberOfLines={2} style={styles.itemText}>
              {t(task.title)}
            </AppText>
            <AppText type="caption" style={{ color: tone }}>
              {task.lifepoints}
            </AppText>
            {isTracked(task) && <View style={[styles.trackedDot, { backgroundColor: MyTheme.primaryAccent }]} />}
          </Pressable>
        );
      })}
    </View>
  );

  const receipt = (
    <View style={styles.receiptWrap}>
      <View style={styles.paper}>
        <AppText bold style={[styles.ink, styles.shop]}>
          LIFEPOINTS
        </AppText>
        <AppText type="caption" style={[styles.inkMuted, styles.centerText]}>
          {t("catalogVariants.receiptSubtitle")}
        </AppText>
        <View style={styles.dashed} />
        {items.length ? (
          items.map((task) => (
            <Pressable
              key={task.id}
              onPress={() => toggle(task)}
              accessibilityRole="button"
              accessibilityHint={t("catalogVariants.receiptRemove")}
              style={styles.line}
            >
              <AppText numberOfLines={1} style={[styles.ink, styles.lineTitle]}>
                {t(task.title)}
              </AppText>
              <View style={styles.leader} />
              <AppText bold style={styles.ink}>
                {task.lifepoints} LP
              </AppText>
            </Pressable>
          ))
        ) : (
          <AppText type="caption" style={[styles.inkMuted, styles.centerText]}>
            {t("catalogVariants.receiptEmpty")}
          </AppText>
        )}
        <View style={styles.dashed} />
        <View style={styles.line}>
          <AppText style={styles.inkMuted}>{t("catalogVariants.receiptTime")}</AppText>
          <View style={styles.flex} />
          <AppText style={styles.inkMuted}>{t("catalogVariants.minutes", { count: sumMinutes(items) })}</AppText>
        </View>
        <View style={styles.line}>
          <AppText bold style={[styles.ink, styles.total]}>
            {t("catalogVariants.receiptTotal")}
          </AppText>
          <View style={styles.flex} />
          <AppText bold style={[styles.ink, styles.total]}>
            {sumLp(items)} LP
          </AppText>
        </View>
        <View style={styles.barcode}>
          {Array.from({ length: 32 }, (_, i) => (
            <View key={i} style={[styles.bar, { width: (i * 7) % 3 === 0 ? 3 : 1 }]} />
          ))}
        </View>
      </View>
      <View style={styles.teeth}>
        {Array.from({ length: TEETH }, (_, i) => (
          <View key={i} style={styles.tooth} />
        ))}
      </View>
    </View>
  );

  const body = (
    <View style={styles.wrapper}>
      <AppText type="caption">{t("catalogVariants.receiptHint")}</AppText>
      {shelf}
      {receipt}
      <View style={styles.actions}>
        <AppButton
          variant="outline"
          title={t("catalogVariants.receiptClear")}
          onPress={() => setIds([])}
          disabled={!items.length}
        />
        <AppButton
          title={t("catalogVariants.receiptRedeem")}
          icon={<Icon name="checkmark" size={16} color={MyTheme.background} outline={false} />}
          onPress={redeem}
          disabled={!items.length}
          style={styles.flex}
        />
      </View>
      {items.length > 0 && (
        <AppText type="caption" style={styles.centerText}>
          {t("catalogVariants.receiptAverage", {
            lp: Math.round(sumLp(items) / Math.max(1, sumMinutes(items)))
          })}
        </AppText>
      )}
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "receipt" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => body}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md
    },
    shelf: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.sm
    },
    item: {
      width: "31.5%",
      alignItems: "center",
      gap: 4,
      padding: Spacing.sm,
      borderRadius: Spacing.borderRadius.md,
      borderWidth: 1,
      backgroundColor: theme.glas
    },
    itemText: {
      color: theme.text,
      textAlign: "center",
      fontSize: 12,
      lineHeight: 15,
      minHeight: 30
    },
    trackedDot: {
      position: "absolute",
      top: 6,
      right: 6,
      width: 6,
      height: 6,
      borderRadius: 3
    },
    receiptWrap: {
      marginHorizontal: Spacing.md,
      transform: [{ rotate: "-0.8deg" }]
    },
    paper: {
      backgroundColor: PAPER,
      padding: Spacing.md,
      paddingBottom: Spacing.sm,
      borderTopLeftRadius: 4,
      borderTopRightRadius: 4,
      gap: Spacing.xs
    },
    teeth: {
      flexDirection: "row",
      height: 8,
      overflow: "hidden"
    },
    tooth: {
      flex: 1,
      height: 12,
      marginTop: -6,
      backgroundColor: PAPER,
      transform: [{ rotate: "45deg" }, { scale: 0.72 }]
    },
    ink: {
      color: INK
    },
    inkMuted: {
      color: addOpacity(INK, 0.6)
    },
    shop: {
      textAlign: "center",
      letterSpacing: 4
    },
    centerText: {
      textAlign: "center"
    },
    dashed: {
      borderBottomWidth: 1,
      borderStyle: "dashed",
      borderColor: addOpacity(INK, 0.35),
      marginVertical: Spacing.xs
    },
    line: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: Spacing.xs
    },
    lineTitle: {
      flexShrink: 1
    },
    leader: {
      flex: 1,
      borderBottomWidth: 1,
      borderStyle: "dotted",
      borderColor: addOpacity(INK, 0.4),
      marginBottom: 5
    },
    total: {
      fontSize: 18
    },
    barcode: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 2,
      height: 32,
      marginTop: Spacing.sm
    },
    bar: {
      height: "100%",
      backgroundColor: INK
    },
    actions: {
      flexDirection: "row",
      gap: Spacing.sm
    },
    flex: {
      flex: 1
    },
    pressed: {
      opacity: 0.75
    }
  });

export default ReceiptVariant;
