import { memo, useCallback, useMemo } from "react";
import { ScrollView, StyleSheet } from "react-native";

import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";

import AppButton from "./AppButton";
import AppSkeleton from "./AppSkeleton";

const CategoryButtons = memo(({ categories = [], activeCat, setActiveCat, isLoading }) => {
  const containerStyle = useMemo(
    () => ({
      paddingHorizontal: Spacing.md,
      gap: Spacing.sm
    }),
    []
  );

  const renderSkeletons = useMemo(
    () =>
      Array.from({ length: 4 }).map((_, i) => (
        <AppSkeleton key={i} width={80} height={45} radius={Radius.full} />
      )),
    []
  );

  const handlePress = useCallback(
    (id) => {
      setActiveCat(id);
    },
    [setActiveCat]
  );
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scrollView}
      contentContainerStyle={containerStyle}
    >
      {isLoading
        ? renderSkeletons
        : categories.map((cat) => (
            <CategoryItem key={cat.id} category={cat} isActive={activeCat === cat.id} onPress={handlePress} />
          ))}
    </ScrollView>
  );
});

const CategoryItem = memo(({ category, isActive, onPress }) => {
  const handleItemPress = useCallback(() => {
    onPress(category.id);
  }, [onPress, category.id]);

  return <AppButton title={category.label} variant={isActive ? "primary" : "secondary"} onPress={handleItemPress} />;
});

const styles = StyleSheet.create({
  scrollView: {
    marginBottom: Spacing.lg
  }
});

CategoryItem.displayName = "CategoryItem";
CategoryButtons.displayName = "CategoryButtons";

export default CategoryButtons;
