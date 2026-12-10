import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Animated, StyleSheet, View } from "react-native";

import { useMyProfile } from "@/api/profile/useMyProfile";
import FormError from "@/components/auth/FormError";
import FeedItem from "@/components/home/FeedItem";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import LevelUpModal from "@/components/LevelUpModal";
import AppButton from "@/components/ui/AppButton";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";
import { useHome } from "@/hooks/useHome";
import useStore from "@/store/useStore";

const SKELETON_ITEMS = [1, 2, 3];

export default function HomeScreen() {
  const { t } = useTranslation("home");
  const { feedItems, isLoading, isError, retry, isRefreshing, now, refreshHomeData, loadMore } = useHome();
  const [displayedItems, setDisplayedItems] = useState([]);
  const scrollY = useMemo(() => new Animated.Value(0), []);
  const showLevelUpModal = useStore((state) => state.showLevelUpModal);
  const setShowLevelUpModal = useStore((state) => state.setShowLevelUpModal);
  // Neues Level aus der Belohnung des Servers (useRunMutations schreibt sie in den GET /me-Cache)
  const { data: myProfile } = useMyProfile();
  const level = myProfile?.level;

  useEffect(() => {
    if (feedItems?.length > 0) {
      setDisplayedItems(feedItems);
    }
  }, [feedItems]);

  // GET /feed fehlgeschlagen: Hinweis mit „Erneut versuchen“ über den (Mock-)Posts
  const renderHeader = useMemo(
    () => (
      <View style={[styles.paddedContent, styles.feedHeaderOffset, styles.header]}>
        <SectionHeader title={"Feed"} />
        {isError && (
          <View style={styles.errorRow}>
            <View style={styles.errorText}>
              <FormError message={t("Posts could not be loaded.")} />
            </View>
            <AppButton size="sm" variant="outline" title={t("Try again")} onPress={() => retry()} />
          </View>
        )}
      </View>
    ),
    [isError, retry, t]
  );

  const renderItem = useCallback(
    ({ item }) => <FeedItem {...item} now={now} isLoading={isLoading} />,
    [isLoading, now]
  );

  const renderFooter = useCallback(() => <View style={styles.emptyFooter} />, []);

  return (
    <ScreenWrapper variant="list" scrollY={scrollY} scrollable={false}>
      <AnimatedScreenList
        scrollY={scrollY}
        data={isLoading ? SKELETON_ITEMS : displayedItems}
        keyExtractor={(item, index) => (isLoading ? `skel-${index}` : String(item.id))}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        onRefresh={refreshHomeData}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshing={isRefreshing}
        renderItem={renderItem}
        extraData={now}
      />
      <LevelUpModal visible={showLevelUpModal} level={level} onTransitionEnd={() => setShowLevelUpModal(false)} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  paddedContent: {
    paddingHorizontal: Spacing.md
  },
  // Abstand zur Toolbar
  feedHeaderOffset: {
    marginTop: Spacing.md
  },
  header: {
    gap: Spacing.sm
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md
  },
  errorText: {
    flex: 1
  },
  emptyFooter: {
    height: Spacing.xl
  }
});
