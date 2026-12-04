import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";

const TILTS = ["-4deg", "3deg", "-2deg", "5deg", "-3deg", "2deg"];

// 20 · Sammelalbum: jede Kategorie ist eine Albumseite zum Durchblättern. Erledigte Tasks sind
// eingeklebte Sticker (schräg, farbig, mit Anzahl), offene Tasks leere Felder mit gestrichelter Kontur.
const AlbumVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { width } = useWindowDimensions();
  const { groups, openTask, completionCount } = catalog;
  const [page, setPage] = useState(0);
  const pageWidth = Math.min(width, 560);

  const collected = groups.reduce(
    (sum, group) => sum + group.tasks.filter((task) => completionCount(task) > 0).length,
    0
  );
  const total = groups.reduce((sum, group) => sum + group.count, 0);

  const renderPage = ({ item: group, index }) => {
    const tone = categoryTone(group.category);
    const have = group.tasks.filter((task) => completionCount(task) > 0).length;
    return (
      <View style={{ width: pageWidth, paddingHorizontal: Spacing.md }}>
        <View style={[styles.page, { borderColor: addOpacity(tone, 0.35) }]}>
          <View style={styles.pageHead}>
            <View>
              <AppText type="caption" bold style={[styles.kicker, { color: tone }]}>
                {t("catalogVariants.albumPage", { page: index + 1 })}
              </AppText>
              <AppText type="h2">{t(`categories.${group.category}`, group.category)}</AppText>
            </View>
            <View style={[styles.counter, { borderColor: tone }]}>
              <AppText bold style={{ color: tone }}>
                {have}/{group.count}
              </AppText>
            </View>
          </View>
          <View style={styles.slots}>
            {group.tasks.map((task, i) => {
              const count = completionCount(task);
              const owned = count > 0;
              return (
                <Pressable
                  key={task.id}
                  onPress={() => openTask(task)}
                  accessibilityRole="button"
                  accessibilityLabel={t(task.title)}
                  accessibilityState={{ checked: owned }}
                  style={styles.slot}
                >
                  {owned ? (
                    <View style={[styles.sticker, { transform: [{ rotate: TILTS[i % TILTS.length] }] }]}>
                      <TaskGlyph icon={task.icon} tone={tone} size={60} round filled />
                      {count > 1 && (
                        <View style={styles.badge}>
                          <AppText type="caption" bold style={styles.badgeText}>
                            ×{count}
                          </AppText>
                        </View>
                      )}
                    </View>
                  ) : (
                    <View style={styles.empty}>
                      <Icon name={task.icon} size={24} color={addOpacity(MyTheme.text, 0.25)} />
                    </View>
                  )}
                  <AppText
                    type="caption"
                    bold={owned}
                    numberOfLines={2}
                    style={[styles.slotText, owned && styles.owned]}
                  >
                    {t(task.title)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    );
  };

  const album = (
    <View style={styles.wrapper}>
      <View style={styles.summary}>
        <Icon name="bookmark" size={18} color={MyTheme.gold} outline={false} />
        <AppText bold style={styles.flex}>
          {t("catalogVariants.albumCollected", { done: collected, total })}
        </AppText>
      </View>
      <FlatList
        horizontal
        pagingEnabled
        data={groups}
        keyExtractor={(group) => group.category}
        renderItem={renderPage}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => setPage(Math.round(event.nativeEvent.contentOffset.x / pageWidth))}
      />
      <View style={styles.dots}>
        {groups.map((group, index) => (
          <View
            key={group.category}
            style={[styles.dot, index === page && { backgroundColor: categoryTone(group.category), width: 18 }]}
          />
        ))}
      </View>
      <AppText type="caption" style={styles.center}>
        {t("catalogVariants.albumHint")}
      </AppText>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "album" }]}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={() => album}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      gap: Spacing.md
    },
    summary: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      marginHorizontal: Spacing.md,
      padding: Spacing.md,
      borderRadius: Spacing.borderRadius.md,
      backgroundColor: addOpacity(theme.gold, 0.08)
    },
    page: {
      minHeight: 420,
      padding: Spacing.lg,
      gap: Spacing.lg,
      borderRadius: Spacing.borderRadius.lg,
      borderWidth: 1,
      backgroundColor: theme.primary
    },
    pageHead: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center"
    },
    kicker: {
      textTransform: "uppercase",
      letterSpacing: 1.2
    },
    counter: {
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs,
      borderRadius: Spacing.borderRadius.full,
      borderWidth: 1.5
    },
    slots: {
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: Spacing.lg
    },
    slot: {
      width: "33.33%",
      alignItems: "center",
      gap: Spacing.sm
    },
    sticker: {
      padding: 4,
      borderRadius: 40,
      backgroundColor: theme.text,
      boxShadow: "0px 4px 8px rgba(0, 0, 0, 0.4)"
    },
    badge: {
      position: "absolute",
      right: -6,
      top: -4,
      paddingHorizontal: 6,
      borderRadius: Spacing.borderRadius.full,
      backgroundColor: theme.gold
    },
    badgeText: {
      color: theme.background,
      fontSize: 11,
      lineHeight: 16
    },
    empty: {
      width: 68,
      height: 68,
      borderRadius: 34,
      borderWidth: 1.5,
      borderStyle: "dashed",
      borderColor: theme.inputBorder,
      alignItems: "center",
      justifyContent: "center"
    },
    slotText: {
      textAlign: "center",
      paddingHorizontal: Spacing.xs
    },
    owned: {
      color: theme.text
    },
    dots: {
      flexDirection: "row",
      justifyContent: "center",
      gap: Spacing.xs
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.inputBorder
    },
    center: {
      textAlign: "center"
    },
    flex: {
      flex: 1
    }
  });

export default AlbumVariant;
