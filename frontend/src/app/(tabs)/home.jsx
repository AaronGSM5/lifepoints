import { useCallback, useEffect, useMemo, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { useMyProfile } from "@/api/profile/useMyProfile";
import FeedItem from "@/components/home/FeedItem";
import AnimatedScreenList from "@/components/layout/AnimatedScreenList";
import ScreenWrapper from "@/components/layout/ScreenWrapper";
import LevelUpModal from "@/components/LevelUpModal";
import SectionHeader from "@/components/ui/SectionHeader";
import { Spacing } from "@/constants/Spacing";
import { useHome } from "@/hooks/useHome";
import useStore from "@/store/useStore";

const SKELETON_ITEMS = [1, 2, 3];

export default function HomeScreen() {
  const { feedItems, isLoading, isRefreshing, now, refreshHomeData } = useHome();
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

  const renderHeader = useMemo(
    () => <SectionHeader title={"Feed"} style={[styles.paddedContent, styles.feedHeaderOffset]} />,
    []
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
  emptyFooter: {
    height: Spacing.xl
  }
});
