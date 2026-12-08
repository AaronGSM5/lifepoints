import { useCallback, useEffect, useMemo, useState } from "react";

import { useFocusEffect } from "expo-router";

import { mockFeedItems } from "@/mocks/FeedData";
import useStore from "@/store/useStore";
import { DEBUG_FORCE_LOADING } from "@/utils/debugForceLoading";

export const useHome = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Bezugszeitpunkt für "vor X Minuten": wird nur beim Fokus und beim Aktualisieren neu gesetzt
  const [now, setNow] = useState(Date.now);

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
    }, [])
  );

  const feedItems = useStore((state) => state.feedItems);
  const setFeedItems = useStore((state) => state.setFeedItems);
  const myPosts = useStore((state) => state.myPosts);

  useEffect(() => {
    if (!feedItems?.length) {
      setIsLoading(true);
      setFeedItems(mockFeedItems);
      setIsLoading(false);
    }
  }, [feedItems, setFeedItems]);

  const refreshHomeData = useCallback(async () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setFeedItems(mockFeedItems);
      setNow(Date.now());
      setIsRefreshing(false);
    }, 1000);
  }, [setFeedItems]);

  // Eigene Posts zuerst, nur Bild-Posts
  const visibleFeedItems = useMemo(() => {
    const baseItems = feedItems.length > 0 ? feedItems : mockFeedItems;
    return [...(myPosts || []), ...baseItems].filter((item) => item.type !== "video");
  }, [feedItems, myPosts]);

  return {
    feedItems: visibleFeedItems,
    isLoading: DEBUG_FORCE_LOADING || isLoading, // TEMPORÄR
    isRefreshing,
    now,
    refreshHomeData
  };
};
