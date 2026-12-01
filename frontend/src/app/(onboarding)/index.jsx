import React, { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";

import { useRouter } from "expo-router";

import ScreenFooter from "@/components/layout/ScreenFooter";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import OnboardingItem from "@/components/onboarding/OnboardingItem";
import SlidePaginator from "@/components/onboarding/SlidePaginator";
import AppButton from "@/components/ui/AppButton";
import { FEATURES } from "@/constants/FeatureFlags";
import { onboardingSlides } from "@/constants/OnboardingContent";
import useStore from "@/store/useStore";

export default function OnboardingScreen() {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const { t } = useTranslation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const slidesRef = useRef(null);
  const completeOnboarding = useStore((state) => state.setHasCompletedOnboarding);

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
    } else if (FEATURES.onboardingSurvey) {
      router.replace("/survey");
    } else {
      // MVP: ohne Survey direkt zum Login
      completeOnboarding(true);
      router.replace("/auth/login");
    }
  }, [currentIndex, width, router, completeOnboarding]);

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
