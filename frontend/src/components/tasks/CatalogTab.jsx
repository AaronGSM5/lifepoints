import React, { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import CatalogVariantBar from "@/components/tasks/catalog/CatalogVariantBar";
import { findVariant } from "@/components/tasks/catalog/catalogVariants";
import CatalogVariantSheet from "@/components/tasks/catalog/CatalogVariantSheet";
import { useCatalog } from "@/components/tasks/catalog/useCatalog";
import AppLoadingSpinner from "@/components/ui/AppLoadingSpinner";
import EmptyView from "@/components/ui/EmptyView";
import { Spacing } from "@/constants/Spacing";
import { useAppTheme } from "@/hooks/useAppTheme";
import useStore from "@/store/useStore";

// Katalog-Tab: lädt die Tasks einmal und rendert die gewählte Darstellung (Umschalten über das Bottom Sheet)
const CatalogTab = ({ scrollY, onOpenInstaTracking }) => {
  const MyTheme = useAppTheme();
  const { t } = useTranslation(["tasks", "common"]);
  const catalog = useCatalog({ onOpenInstaTracking });
  const variantKey = useStore((state) => state.catalogVariant);
  const setCatalogVariant = useStore((state) => state.setCatalogVariant);
  const [sheetVisible, setSheetVisible] = useState(false);
  const variant = findVariant(variantKey);
  const Variant = variant.component;

  const handleSelect = useCallback(
    (key) => {
      setCatalogVariant(key);
      setSheetVisible(false);
    },
    [setCatalogVariant]
  );

  const header = useMemo(
    () => (
      <CatalogVariantBar
        activeKey={variant.key}
        taskCount={catalog.tasks.length}
        categoryCount={catalog.groups.length}
        onPress={() => setSheetVisible(true)}
      />
    ),
    [variant.key, catalog.tasks.length, catalog.groups.length]
  );

  const renderState = (content) => (
    <AnimatedScreenList
      scrollY={scrollY}
      withTopPadding={false}
      data={[{ id: "state" }]}
      keyExtractor={(item) => item.id}
      renderItem={() => <View style={styles.state}>{content}</View>}
    />
  );

  let body;
  if (catalog.isError) {
    body = renderState(
      <EmptyView
        icon="infoCircle"
        iconColor={MyTheme.warning}
        title={t("Could not load tasks")}
        description={t("Please check your internet connection and try again.")}
        actionTitle={t("Try again")}
        onAction={catalog.refetch}
      />
    );
  } else if (catalog.isLoading) {
    body = renderState(<AppLoadingSpinner style={styles.spinner} />);
  } else if (!catalog.tasks.length) {
    body = renderState(
      <EmptyView
        icon="flower"
        iconColor={MyTheme.primaryAccent}
        title={t("No tasks available")}
        description={t(
          "We are currently updating our challenges. But hey, you can shape LifePoints by suggesting a task."
        )}
        actionTitle={t("Refresh")}
        onAction={catalog.refetch}
      />
    );
  } else {
    body = <Variant key={variant.key} catalog={catalog} header={header} scrollY={scrollY} />;
  }

  return (
    <>
      {body}
      <CatalogVariantSheet
        visible={sheetVisible}
        activeKey={variant.key}
        onSelect={handleSelect}
        onClose={() => setSheetVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  state: {
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md
  },
  spinner: {
    marginTop: Spacing.xl
  }
});

export default CatalogTab;
