import React, { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import TaskItem from "@/components/tasks/TaskItem";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";

const CARD_WIDTH = 280;

// 01 · Rails: der bisherige Katalog, eine horizontale Reihe pro Kategorie
const RailsVariant = ({ catalog, header, scrollY }) => {
  const { t } = useTranslation("tasks");
  const { groups, openTask } = catalog;

  const renderTask = useCallback(
    ({ item }) => (
      <View style={styles.card}>
        <TaskItem title={item.title} lp={item.lifepoints} icon={item.icon} onNavigate={() => openTask(item)} />
      </View>
    ),
    [openTask]
  );

  const rows = useMemo(() => groups.map((group) => ({ id: group.category, ...group })), [groups]);

  return (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={rows}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <SectionHeader title={t(`categories.${item.category}`, item.category)} style={styles.padded} />
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={item.tasks}
            keyExtractor={(task) => String(task.id)}
            renderItem={renderTask}
            contentContainerStyle={styles.padded}
            snapToInterval={CARD_WIDTH + Spacing.md}
            snapToAlignment="start"
            decelerationRate="fast"
          />
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create({
  row: {
    marginBottom: Spacing.lg
  },
  padded: {
    paddingHorizontal: Spacing.md
  },
  card: {
    width: CARD_WIDTH,
    marginRight: Spacing.md
  }
});

export default RailsVariant;
