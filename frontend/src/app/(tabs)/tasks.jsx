import React, { useCallback, useMemo, useState } from "react";
import { Animated } from "react-native";

import { router } from "expo-router";

import InstaTrackingModal from "@/components/home/InstaTrackingModal";
import SegmentedTabScreen from "@/components/layout/SegmentedTabScreen";
import CatalogTab from "@/components/tasks/CatalogTab";
import QuestModal from "@/components/tasks/QuestModal";
import TodayTab from "@/components/tasks/TodayTab";
import TrackErrorNotice from "@/components/tasks/TrackErrorNotice";
import { questCatalog } from "@/constants/QuestCatalog";
import { useTaskActions } from "@/hooks/useTaskActions";
import useStore from "@/store/useStore";

const TAB_CONFIG = [
  { key: "today", label: "Today" },
  { key: "catalog", label: "Catalog" }
];
const TABS = TAB_CONFIG.map((tab) => tab.label);

const TasksScreen = () => {
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [questmodalVisible, setQuestModalVisible] = useState(false);
  const [taskToTrack, setTaskToTrack] = useState(null);
  const [instaTrackingModalVisible, setInstaTrackingModalVisible] = useState(false);
  const scrollY = useMemo(() => new Animated.Value(0), []);
  const disableInstaTrackingModal = useStore((state) => state.disableInstaTrackingModal);
  const { completeTask } = useTaskActions();

  const handleInstaTrackingConfirm = useCallback(
    (dontShowAgain) => {
      setInstaTrackingModalVisible(false);

      if (dontShowAgain) {
        disableInstaTrackingModal();
      }

      if (taskToTrack) {
        const completed = completeTask(taskToTrack);
        setTaskToTrack(null);
        if (completed) {
          router.push({
            pathname: "/task-completed",
            params: { title: completed.title, completionRef: completed.completionRef, redirectUrl: "/(tabs)/tasks" }
          });
        }
      }
    },
    [completeTask, taskToTrack, disableInstaTrackingModal]
  );

  const renderActiveTab = () => {
    const handleOpenInstaTracking = (task) => {
      setTaskToTrack(task);
      setInstaTrackingModalVisible(true);
    };

    const handleOpenQuestModal = () => {
      setQuestModalVisible(true);
    };

    const catalogIndex = TAB_CONFIG.findIndex((tab) => tab.key === "catalog");

    switch (TAB_CONFIG[activeTabIndex]?.key) {
      case "catalog":
        return <CatalogTab scrollY={scrollY} onOpenInstaTracking={handleOpenInstaTracking} />;
      case "today":
      default:
        return (
          <TodayTab
            scrollY={scrollY}
            onOpenQuestModal={handleOpenQuestModal}
            onOpenCatalog={() => setActiveTabIndex(catalogIndex)}
          />
        );
    }
  };

  return (
    <SegmentedTabScreen tabs={TABS} activeIndex={activeTabIndex} onTabChange={setActiveTabIndex} scrollY={scrollY}>
      <TrackErrorNotice />
      {renderActiveTab()}
      <InstaTrackingModal
        visible={instaTrackingModalVisible}
        onClose={() => setInstaTrackingModalVisible(false)}
        onConfirm={handleInstaTrackingConfirm}
      />
      <QuestModal visible={questmodalVisible} onClose={() => setQuestModalVisible(false)} mockQuests={questCatalog} />
    </SegmentedTabScreen>
  );
};

export default TasksScreen;
