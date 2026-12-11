import React, { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";

import { useCompleteOnboarding } from "@/api/profile/useCompleteOnboarding";
import ScreenFooter from "@/components/layout/ScreenFooter";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import OnboardingItem from "@/components/onboarding/OnboardingItem";
import SlidePaginator from "@/components/onboarding/SlidePaginator";
import AppButton from "@/components/ui/AppButton";
import { onboardingSlides } from "@/constants/OnboardingContent";
import useStore from "@/store/useStore";

export default function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const { t } = useTranslation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const slidesRef = useRef(null);
  const setNeedsOnboarding = useStore((state) => state.setNeedsOnboarding);
  const { mutate: saveOnboarding } = useCompleteOnboarding();

  const viewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      const newIndex = viewableItems[0].index;
      setCurrentIndex((prev) => (prev !== newIndex ? newIndex : prev));
    }
  }, []);

  const viewConfig = useMemo(() => ({ viewAreaCoveragePercentThreshold: 50 }), []);

  const getItemLayout = useCallback(
    (_, index) => ({
      length: width,
      offset: width * index,
      index
    }),
    [width]
  );

  const scrollToNext = useCallback(() => {
    if (currentIndex < onboardingSlides.length - 1) {
      const nextOffset = (currentIndex + 1) * width;

      slidesRef.current?.scrollToOffset({
        offset: nextOffset,
        animated: true
      });
    } else {
      // Erst speichern, dann sofort weiter: die App wartet nicht auf den Server (auch offline nutzbar).
      // Kein eigenes Navigieren: der Guard im Root-Layout leitet nach Home um.
      saveOnboarding();
      setNeedsOnboarding(false);
    }
  }, [currentIndex, width, saveOnboarding, setNeedsOnboarding]);

  const renderItem = useCallback(({ item }) => <OnboardingItem item={item} />, []);

  return (
    <ScreenWrapper variant="stack" style={styles.edgeToEdge}>
      <View style={styles.container}>
        <View style={styles.content}>
          <FlatList
            data={onboardingSlides}
            renderItem={renderItem}
            horizontal
            showsHorizontalScrollIndicator={false}
            pagingEnabled={true}
            bounces={false}
            keyExtractor={(item) => item.id}
            onViewableItemsChanged={viewableItemsChanged}
            viewabilityConfig={viewConfig}
            ref={slidesRef}
            getItemLayout={getItemLayout}
          />
        </View>
        <ScreenFooter>
          <SlidePaginator data={onboardingSlides} currentIndex={currentIndex} />

          <AppButton
            title={currentIndex === onboardingSlides.length - 1 ? t("Let's go") : t("Continue")}
            onPress={scrollToNext}
          />
        </ScreenFooter>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  // Die Slides nutzen die volle Bildschirmbreite (pagingEnabled).
  edgeToEdge: {
    paddingHorizontal: 0
  },
  container: {
    flex: 1
  },
  content: {
    flex: 1
  }
});
