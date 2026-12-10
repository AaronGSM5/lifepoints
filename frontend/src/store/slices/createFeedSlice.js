// Logout: geladene Feed-Daten des Kontos verwerfen (eigene Posts liegen auf dem Server, GET /feed)
export const getFeedResetState = () => ({ feedItems: [], videoProgress: {} });

export const createFeedSlice = (set) => ({
  feedItems: [],
  setFeedItems: (items) => set({ feedItems: items }),
  videoProgress: {},
  setVideoProgress: (id, time) => set((state) => ({ videoProgress: { ...state.videoProgress, [id]: time, } }))
});
