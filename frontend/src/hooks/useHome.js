import { useCallback, useEffect, useMemo, useState } from "react";

import { useFocusEffect } from "expo-router";

import { useFeed } from "@/api/posts/usePosts";
import { mockFeedItems } from "@/mocks/FeedData";
import useStore from "@/store/useStore";

// Home-Feed: echte Posts aus GET /feed oben (eigene und gefolgte), die Mock-Posts darunter,
// bis Folgen und Feed vollständig angebunden sind.
export const useHome = () => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  // Bezugszeitpunkt für "vor X Minuten": wird nur beim Fokus und beim Aktualisieren neu gesetzt
  const [now, setNow] = useState(Date.now);
  // Die Tabs bleiben gemountet: ohne diese Prüfung liefe das Nachladen auch in den anderen Tabs weiter
  const [isFocused, setIsFocused] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      setIsFocused(true);
      return () => setIsFocused(false);
    }, [])
  );

  const {
    data,
    posts,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useFeed({ poll: isFocused });

  const feedItems = useStore((state) => state.feedItems);
  const setFeedItems = useStore((state) => state.setFeedItems);

  useEffect(() => {
    if (!feedItems?.length) setFeedItems(mockFeedItems);
  }, [feedItems, setFeedItems]);

  const refreshHomeData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } finally {
      setFeedItems(mockFeedItems);
      setNow(Date.now());
      setIsRefreshing(false);
    }
  }, [refetch, setFeedItems]);

  // Weitere Seiten von GET /feed beim Scrollen ans Listenende
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Server-Posts zuerst, nur Bild-Posts
  const visibleFeedItems = useMemo(() => {
    const mockItems = feedItems.length > 0 ? feedItems : mockFeedItems;
    return [...posts, ...mockItems].filter((item) => item.type !== "video");
  }, [posts, feedItems]);

  return {
    feedItems: visibleFeedItems,
    isLoading,
    // Fehler nur ohne geladene Posts; scheitert ein Nachladen (Aktualisieren, nächste Seite), bleibt der letzte Stand stehen
    isError: isError && !data,
    retry: refetch,
    isRefreshing,
    now,
    refreshHomeData,
    loadMore
  };
};
