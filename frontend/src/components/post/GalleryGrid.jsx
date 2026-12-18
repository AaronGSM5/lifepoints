import React, { memo, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View } from "react-native";

// expo-image statt Image aus react-native: nur expo-image lädt auf iOS Mediathek-URLs (ph://)
import { Image } from "expo-image";

import AppPressable from "@/components/ui/AppPressable";
import AppText from "@/components/ui/AppText";
import { Radius } from "@/constants/Radius";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";

// Galerie von Screen 1: 4 Spalten, quadratische Kacheln, gewähltes Foto mit mint-grünem Rahmen und „1“-Badge
const GalleryGrid = memo(
  ({
    assets,
    selectedUri,
    onSelect,
    onEndReached,
    tileSize,
    gap,
    columns,
    contentPaddingBottom,
    ListHeaderComponent
  }) => {
    const MyTheme = useAppTheme();
    const styles = useMemo(() => getStyles(MyTheme), [MyTheme]);
    const { t } = useTranslation("post");

    const renderItem = useCallback(
      ({ item }) => {
        const isSelected = item.uri === selectedUri;
        return (
          <AppPressable
            testID={`gallery-tile-${item.id}`}
            onPress={() => onSelect(item)}
            accessibilityRole="imagebutton"
            accessibilityLabel={t("Photo")}
            accessibilityState={{ selected: isSelected }}
            style={{ width: tileSize, height: tileSize }}
          >
            <Image source={{ uri: item.uri }} style={styles.image} contentFit="cover" recyclingKey={item.id} />
            {isSelected && (
              <View style={styles.selected}>
                <View style={styles.badge}>
                  <AppText bold type="small" style={styles.badgeText}>
                    1
                  </AppText>
                </View>
              </View>
            )}
          </AppPressable>
        );
      },
      [onSelect, selectedUri, styles, t, tileSize]
    );

    return (
      <FlatList
        testID="gallery-grid"
        data={assets}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        numColumns={columns}
        columnWrapperStyle={{ gap }}
        contentContainerStyle={{ gap, paddingBottom: contentPaddingBottom }}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={ListHeaderComponent}
        showsVerticalScrollIndicator={false}
      />
    );
  }
);
GalleryGrid.displayName = "GalleryGrid";

export default GalleryGrid;

const getStyles = (theme) =>
  StyleSheet.create({
    image: {
      width: "100%",
      height: "100%",
      backgroundColor: theme.surface
    },
    selected: {
      ...StyleSheet.absoluteFill,
      borderWidth: 3,
      borderColor: theme.accent
    },
    badge: {
      position: "absolute",
      top: Spacing.xs,
      right: Spacing.xs,
      width: 22,
      height: 22,
      borderRadius: Radius.full,
      backgroundColor: theme.accent,
      alignItems: "center",
      justifyContent: "center"
    },
    badgeText: {
      color: theme.textOnAccent
    }
  });
