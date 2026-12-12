import { act, renderHook } from "@testing-library/react-native";
import { useFocusEffect } from "expo-router";

import { useHome } from "@/hooks/useHome";

jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));

let mockFeed;
let mockFeedArgs;
jest.mock("@/api/posts/usePosts", () => ({
  useFeed: (args) => {
    mockFeedArgs = args;
    return mockFeed;
  }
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
    data: { pages: [{ posts: [{ id: "p1", type: "image" }] }] },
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

  // Die Tabs bleiben gemountet: verlässt man Home, hört das Nachladen eines geprüften Posts auf
  it("polls the feed only while the home tab is focused", async () => {
    let onFocus;
    useFocusEffect.mockImplementation((callback) => {
      onFocus = callback;
    });
    await renderHook(() => useHome());

    let onBlur;
    await act(() => {
      onBlur = onFocus();
    });
    expect(mockFeedArgs).toEqual({ poll: true });

    await act(() => onBlur());
    expect(mockFeedArgs).toEqual({ poll: false });
    useFocusEffect.mockReset();
  });

  it("reloads the feed on pull to refresh", async () => {
    const { result } = await renderHook(() => useHome());

    await act(() => result.current.refreshHomeData());

    expect(mockFeed.refetch).toHaveBeenCalledTimes(1);
    expect(result.current.isRefreshing).toBe(false);
  });

  it("reports an error when the first feed page fails", async () => {
    setFeed({ data: undefined, posts: [], isError: true });
    const { result } = await renderHook(() => useHome());

    expect(result.current.isError).toBe(true);
  });

  // TanStack setzt isError auch, wenn nur ein Nachladen scheitert: die Posts bleiben ohne Hinweis stehen
  it("hides the error when a refresh fails but posts are loaded", async () => {
    setFeed({ isError: true });
    const { result } = await renderHook(() => useHome());

    expect(result.current.isError).toBe(false);
    expect(result.current.feedItems.map((item) => item.id)).toEqual(["p1", 2]);
  });

  it("hides the error when the next feed page fails", async () => {
    setFeed({ isError: true, isFetchNextPageError: true, hasNextPage: true });
    const { result } = await renderHook(() => useHome());

    expect(result.current.isError).toBe(false);
  });
});
