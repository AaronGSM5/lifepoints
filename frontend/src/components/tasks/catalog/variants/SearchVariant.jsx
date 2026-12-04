import React, { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { Icon } from "@/components/icons/Icon";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import AppText from "@/components/ui/AppText";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import { addOpacity } from "@/utils/colorHelpers";

import { categoryTone, primaryCategory, searchTasks, taskMinutes } from "../catalogHelpers";
import TaskGlyph from "../TaskGlyph";
import TrackToggle from "../TrackToggle";

// Teil des Titels, der zur Suche passt, hervorgehoben (Groß/Klein egal)
const Highlight = ({ text, query, style, highlightStyle }) => {
  const index = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (index < 0) {
    return (
      <AppText bold numberOfLines={1} style={style}>
        {text}
      </AppText>
    );
  }
  return (
    <AppText bold numberOfLines={1} style={style}>
      {text.slice(0, index)}
      <AppText bold style={highlightStyle}>
        {text.slice(index, index + query.length)}
      </AppText>
      {text.slice(index + query.length)}
    </AppText>
  );
};

// 31 · Suche: Ein großes Suchfeld wie eine Befehlspalette, darunter Vorschläge als Chips.
// Treffer im Titel stehen vor Kategorie und Beschreibung, der passende Teil leuchtet.
const SearchVariant = ({ catalog, header, scrollY }) => {
  const MyTheme = useAppTheme();
  const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
  const { t } = useTranslation("tasks");
  const { tasks, groups, openTask, track, isTracked } = catalog;
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchTasks(tasks, query, t), [tasks, query, t]);
  const trimmed = query.trim();

  const top = (
    <View style={styles.top}>
      <View style={[styles.field, trimmed && styles.fieldActive]}>
        <Icon name="search" size={20} color={trimmed ? MyTheme.primaryAccentText : MyTheme.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t("catalogVariants.searchPlaceholder")}
          placeholderTextColor={MyTheme.muted}
          accessibilityLabel={t("catalogVariants.searchPlaceholder")}
          autoCorrect={false}
          returnKeyType="search"
          style={styles.input}
        />
        {query.length > 0 && (
          <Icon
            name="close"
            size={18}
            color={MyTheme.muted}
            onPress={() => setQuery("")}
            accessibilityLabel={t("catalogVariants.searchClear")}
          />
        )}
      </View>
      <View style={styles.suggestions}>
        {groups.map((group) => {
          const label = t(`categories.${group.category}`, group.category);
          const tone = categoryTone(group.category);
          return (
            <Pressable
              key={group.category}
              onPress={() => setQuery(label)}
              accessibilityRole="button"
              style={[styles.suggestion, { borderColor: addOpacity(tone, 0.45) }]}
            >
              <View style={[styles.dot, { backgroundColor: tone }]} />
              <AppText type="caption" bold style={styles.suggestionText}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText type="caption" style={styles.resultCount}>
        {trimmed
          ? t("catalogVariants.searchResults", { count: results.length, query: trimmed })
          : t("catalogVariants.searchAll", { count: tasks.length })}
      </AppText>
    </View>
  );

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={results}
      keyExtractor={(item) => String(item.id)}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <>
          {header}
          {top}
        </>
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Icon name="search" size={36} color={MyTheme.muted} />
          <AppText type="title">{t("catalogVariants.searchNothing")}</AppText>
          <AppText type="caption" style={styles.center}>
            {t("catalogVariants.searchNothingHint")}
          </AppText>
        </View>
      }
      contentContainerStyle={styles.content}
      renderItem={({ item: task }) => {
        const tone = categoryTone(primaryCategory(task));
        return (
          <Pressable
            onPress={() => openTask(task)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <TaskGlyph icon={task.icon} tone={tone} size={40} />
            <View style={styles.flex}>
              <Highlight
                text={t(task.title)}
                query={trimmed}
                highlightStyle={{ color: MyTheme.primaryAccentText }}
              />
              <AppText type="caption" numberOfLines={1}>
                {t(`categories.${primaryCategory(task)}`, primaryCategory(task))} · {task.lifepoints} LP ·{" "}
                {t("catalogVariants.minutes", { count: taskMinutes(task) })}
              </AppText>
            </View>
            <TrackToggle tracked={isTracked(task)} onPress={() => track(task)} size={32} />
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
    top: {
      gap: Spacing.md,
      marginBottom: Spacing.sm
    },
    field: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.sm,
      paddingHorizontal: Spacing.md,
      height: 52,
      borderRadius: Spacing.borderRadius.lg,
      backgroundColor: addOpacity(theme.primary, 0.9),
      borderWidth: 1,
      borderColor: theme.inputBorder
    },
    fieldActive: {
      borderColor: theme.primaryAccent
    },
    input: {
      flex: 1,
      color: theme.text,
      fontFamily: "Inter-Regular",
      fontSize: 16,
      height: "100%"
    },
    suggestions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: Spacing.sm
    },
    suggestion: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: Spacing.md,
      paddingVertical: 6,
      borderRadius: Spacing.borderRadius.full,
      borderWidth: 1,
      backgroundColor: theme.glas
    },
    suggestionText: {
      color: theme.text
    },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4
    },
    resultCount: {
      textTransform: "uppercase",
      letterSpacing: 1
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: Spacing.md,
      paddingVertical: Spacing.sm + 2,
      borderBottomWidth: 1,
      borderColor: theme.separator
    },
    empty: {
      alignItems: "center",
      gap: Spacing.sm,
      paddingVertical: Spacing.xl
    },
    center: {
      textAlign: "center"
    },
    flex: {
      flex: 1,
      gap: 2
    },
    pressed: {
      opacity: 0.7
    }
  });

export default SearchVariant;
