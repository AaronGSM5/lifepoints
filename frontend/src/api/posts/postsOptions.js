import { infiniteQueryOptions } from "@tanstack/react-query";

import { mapPost } from "./postsMappers";
import { apiRequest } from "../client/api";

export const postsKeys = {
  all: ["posts"],
  feed: ["posts", "feed"],
  // Mutation-Key
  create: ["posts", "create"]
};

const FEED_PAGE_SIZE = 20;
// Solange ein eigener Post noch geprüft wird, lädt der Feed regelmäßig nach, bis das Bild da ist
export const PROCESSING_REFETCH_MS = 5000;

const hasProcessingPost = (data) =>
  (data?.pages || []).some((page) => page.posts.some((post) => post.status === "processing"));

// GET /feed: eigene und gefolgte Posts, neueste zuerst, seitenweise per Cursor
export const createFeedQueryOptions = () =>
  infiniteQueryOptions({
    queryKey: postsKeys.feed,
    queryFn: async ({ pageParam }) => {
      const cursor = pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : "";
      const page = await apiRequest(`/feed?limit=${FEED_PAGE_SIZE}${cursor}`);
      return { posts: (page?.data || []).map(mapPost), pagination: page?.pagination };
    },
    initialPageParam: null,
    getNextPageParam: (lastPage) => (lastPage?.pagination?.hasNextPage ? lastPage.pagination.nextCursor : undefined),
    refetchInterval: (query) => (hasProcessingPost(query.state.data) ? PROCESSING_REFETCH_MS : false)
  });
