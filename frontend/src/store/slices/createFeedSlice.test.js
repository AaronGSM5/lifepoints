import { createStore } from "zustand/vanilla";

import { createFeedSlice } from "./createFeedSlice";

describe("createFeedSlice", () => {
  let store;

  beforeEach(() => {
    store = createStore((set, get) => ({
      ...createFeedSlice(set, get)
    }));
  });

  it("should initialize with default feed data", () => {
    expect(store.getState().feedItems).toEqual([])
    expect(store.getState().videoProgress).toEqual({})
  });

  it("should set feed items correctly via setFeedItems", () => {
    store.getState().setFeedItems([{ id: "post1", title: "Hello" }])

    expect(store.getState().feedItems).toEqual([{ id: "post1", title: "Hello" }])
  });

  it("should update video progress for a specific video ID via setVideoProgress", () => {
    store.getState().setVideoProgress("vid_1", 45)

    expect(store.getState().videoProgress["vid_1"]).toBe(45)
  });

  it("should keep existing video progress when updating a new video ID", () => {
    store.getState().setVideoProgress("vid_1", 45)
    store.getState().setVideoProgress("vid_2", 30)

    expect(store.getState().videoProgress["vid_1"]).toBe(45)
    expect(store.getState().videoProgress["vid_2"]).toBe(30)
  });

  it("should add and remove own posts", () => {
    store.getState().addPost({ id: "post-1", description: "Erste gute Tat" })
    store.getState().addPost({ id: "post-2", description: "Zweite gute Tat" })

    expect(store.getState().myPosts.map((post) => post.id)).toEqual(["post-2", "post-1"])

    store.getState().removePost("post-1")

    expect(store.getState().myPosts.map((post) => post.id)).toEqual(["post-2"])
  });

  // Deckt ab: Logout verwirft eigene Posts und geladene Feed-Daten
  // Ablauf: Post, Feed und Video-Fortschritt setzen, resetFeedState, alles leer
  it("should drop own posts and feed data via resetFeedState", () => {
    store.getState().addPost({ id: "post-1" })
    store.getState().setFeedItems([{ id: "feed-1" }])
    store.getState().setVideoProgress("vid_1", 45)

    store.getState().resetFeedState()

    expect(store.getState().myPosts).toEqual([])
    expect(store.getState().feedItems).toEqual([])
    expect(store.getState().videoProgress).toEqual({})
  });
});
