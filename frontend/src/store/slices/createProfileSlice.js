const initialUserState = {
  name: "New User",
  username: "newuser",
  description: "",
  // Nur eine URL vom Backend (GET /me) oder null, nie ein lokaler Dateipfad
  avatar: null,
  // LP, Level und XP stehen nicht im Store: einzige Quelle ist GET /me (progress)
  friends: []
};

// Profil komplett auf den Startzustand (auch Felder, die nicht in initialUserState stehen)
export const getProfileResetState = () => ({
  profile: initialUserState,
  showLevelUpModal: false
});

export const createProfileSlice = (set, get) => ({
  profile: initialUserState,

  showInstaTrackingModal: true,

  showLevelUpModal: false,
  setShowLevelUpModal: (visible) => set({ showLevelUpModal: visible }),

  updateProfile: (newData) =>
    set((state) => ({
      profile: { ...state.profile, ...newData }
    })),

  disableInstaTrackingModal: () => set({ showInstaTrackingModal: false }),

  addFriend: (userId) => {
    const { profile } = get();
    if (profile.friends.includes(userId)) return;
    set((state) => ({
      profile: {
        ...state.profile,
        friends: [...state.profile.friends, userId]
      }
    }));
  },

  // MVP: einseitiges Folgen – `friends` enthält die IDs der Nutzer, denen man folgt
  removeFriend: (userId) =>
    set((state) => ({
      profile: {
        ...state.profile,
        friends: state.profile.friends.filter((id) => id !== userId)
      }
    }))
});
