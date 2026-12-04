import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import CategoryButtons from "@/components/ui/CategoryButtons";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

import { categoryTone, primaryCategory, taskCategories } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";

const COLUMNS = 3;

// 06 · Icon-Galerie: Filter-Chips und ein dichtes 3er-Raster runder Icons wie ein App-Launcher.
// Getrackte Tasks bekommen einen Mint-Ring.
const GalleryVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, groups, openTask, isTracked } = catalog;
  const [activeCat, setActiveCat] = useState("all");

  const categories = useMemo(
    () => [
      { id: "all", label: t("categories.all") },
      ...groups.map((group) => ({ id: group.category, label: t(`categories.${group.category}`, group.category) }))
    ],
    [groups, t]
  );

  const visible = useMemo(
    () => (activeCat === "all" ? tasks : tasks.filter((task) => taskCategories(task).includes(activeCat))),
    [tasks, activeCat]
  );

  const listHeader = (
    <View>
      {header}
      <CategoryButtons categories={categories} activeCat={activeCat} setActiveCat={setActiveCat} />
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={visible}
      numColumns={COLUMNS}
      key={`gallery_${COLUMNS}`}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={listHeader}
      columnWrapperStyle={styles.columns}
      renderItem={({ item }) => {
        const tone = categoryTone(primaryCategory(item));
        const tracked = isTracked(item);
        return (
          <Pressable
            onPress={() => openTask(item)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
          >
            <View>
              <TaskGlyph
                icon={item.icon}
                tone={tone}
                size={68}
                round
                ringColor={tracked ? MyTheme.primaryAccent : undefined}
              />
              <View style={styles.lpBadge}>
                <AppText type="caption" bold style={styles.lpText}>
                  {item.lifepoints}
                </AppText>
              </View>
            </View>
            <AppText type="caption" bold numberOfLines={2} style={styles.title}>
              {t(item.title)}
            </AppText>
          </Pressable>
        );
      }}
    />
  );
};

const getStyles = (theme) =>
  StyleSheet.create({
    columns: {
      paddingHorizontal: Spacing.md,
      gap: Spacing.md,
      marginBottom: Spacing.lg
    },
    cell: {
      flex: 1 / COLUMNS,
      alignItems: "center",
      gap: Spacing.sm
    },
    lpBadge: {
      position: "absolute",
      right: -6,
      bottom: -4,
      minWidth: 30,
      paddingHorizontal: 6,
      paddingVertical: 1,
      borderRadius: Spacing.borderRadius.full,
      backgroundColor: theme.background,
      borderWidth: 1,
      borderColor: theme.primaryAccent,
      alignItems: "center"
    },
    lpText: {
      fontSize: 11,
      lineHeight: 15,
      color: theme.primaryAccentText
    },
    title: {
      color: theme.text,
      textAlign: "center"
    },
    pressed: {
      opacity: 0.7,
      transform: [{ scale: 0.96 }]
    }
  });

export default GalleryVariant;
