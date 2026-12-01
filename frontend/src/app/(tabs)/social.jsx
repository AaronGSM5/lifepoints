import React, { useMemo, useState } from "react";
import { Animated } from "react-native";

import ScreenWrapper from "@/components/layout/ScreenWrapper";
import SegmentedTabScreen from "@/components/layout/SegmentedTabScreen";
import ConnectTab from "@/components/social/ConnectTab";
import ExploreTab from "@/components/social/ExploreTab";
import FriendsTab from "@/components/social/FriendsTab";
import { FEATURES } from "@/constants/FeatureFlags";

const TABS = ["Connect", "Explore"];

// MVP: Chats & Communities ausgeblendet → Social zeigt nur Freunde (Folgen)
const SHOW_COMMUNITY_TABS = FEATURES.chat || FEATURES.communities;

const SocialScreen = () => {
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const scrollY = useMemo(() => new Animated.Value(0), []);

  if (!SHOW_COMMUNITY_TABS) {
    return (
      <ScreenWrapper variant="tab">
        <FriendsTab />
      </ScreenWrapper>
    );
  }

  const renderActiveTab = () => {
    switch (activeTabIndex) {
      case 0:
        return <ConnectTab />;
      case 1:
        return <ExploreTab scrollY={scrollY} />;
      default:
        return <ConnectTab />;
    }
  };

  return (
    <SegmentedTabScreen tabs={TABS} activeIndex={activeTabIndex} onTabChange={setActiveTabIndex} scrollY={scrollY}>
      {renderActiveTab()}
    </SegmentedTabScreen>
  );
};

export default SocialScreen;
