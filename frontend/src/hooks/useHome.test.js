import { act, renderHook } from "@testing-library/react-native";

import { useHome } from "@/hooks/useHome";

jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));

let mockFeed;
jest.mock("@/api/posts/usePosts", () => ({
  useFeed: () => mockFeed
}));

jest.mock("@/mocks/FeedData", () => ({
  mockFeedItems: [
    { id: 1, type: "video" },
    { id: 2, type: "image" }
  ]
}));

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  return {
    __esModule: true,
    default: create((set) => ({ feedItems: [], setFeedItems: (items) => set({ feedItems: items }) }))
  };
});

const setFeed = (changes = {}) => {
  mockFeed = {
    posts: [{ id: "p1", type: "image" }],
    isLoading: false,
    isError: false,
    refetch: jest.fn().mockResolvedValue(),
    fetchNextPage: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
    ...changes
  };
};

describe("useHome", () => {
  beforeEach(() => setFeed());

  // Entscheidung: Posts aus GET /feed oben, Mock-Posts (ohne Videos) darunter
  it("shows the server posts above the mock posts", async () => {
    const { result } = await renderHook(() => useHome());

    expect(result.current.feedItems.map((item) => item.id)).toEqual(["p1", 2]);
  });

  it("loads the next feed page when there is one", async () => {
    setFeed({ hasNextPage: true });
    const { result } = await renderHook(() => useHome());

    await act(() => result.current.loadMore());

    expect(mockFeed.fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it("does not load more on the last feed page", async () => {
    const { result } = await renderHook(() => useHome());

    await act(() => result.current.loadMore());

    expect(mockFeed.fetchNextPage).not.toHaveBeenCalled();
  });

  it("reloads the feed on pull to refresh", async () => {
    const { result } = await renderHook(() => useHome());

    await act(() => result.current.refreshHomeData());

    expect(mockFeed.refetch).toHaveBeenCalledTimes(1);
    expect(result.current.isRefreshing).toBe(false);
  });
});
