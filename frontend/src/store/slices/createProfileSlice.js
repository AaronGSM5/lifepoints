import { trophiesCatalog } from "@/constants/TrophiesCatalog";

const initialUserState = {
  name: "New User",
  username: 'newuser',
  description: "",
  // Nur eine URL vom Backend (GET /me) oder null, nie ein lokaler Dateipfad
  avatar: null,
  // LP, Level und XP stehen nicht im Store: einzige Quelle ist GET /me (progress)
  leagueIndex: 0,
  rankIndex: 0,
  activeFrame: 'frame_default',
  activeStatusBadge: null,
  unlockedCustomizables: ['frame_default'],
  justUnlockedCustomizables: [],
  unlockedTrophies: [],
  justUnlockedTrophies: [],
  popupQueue: [],
  friends: [],
  // Onboarding
  surveyAnswers: {
    goals: [],
    interests: [],
  },
  eventStats: {},
  hasSeenNotificationPrompt: false,
  pushToken: null,
}

// Profil komplett auf den Startzustand (auch Felder, die nicht in initialUserState stehen).
// Benachrichtigungs-Abfrage und Push-Token gehören zum Gerät, nicht zum Konto, und bleiben erhalten.
// Offen: Sobald das Push-Token im Backend registriert wird, beim Logout dort abmelden und beim Login
// für das neue Konto registrieren, sonst bekommt das alte Konto weiter Pushes auf dieses Gerät.
export const getProfileResetState = (state) => ({
  profile: {
    ...initialUserState,
    hasSeenNotificationPrompt: state.profile.hasSeenNotificationPrompt,
    pushToken: state.profile.pushToken
  },
  showLevelUpModal: false
});

export const createProfileSlice = (set, get) => ({
  profile: initialUserState,


  setNotificationPermissionSettings: (hasSeen, token = null) => set((state) => ({
    profile: {
      ...state.profile,
      hasSeenNotificationPrompt: hasSeen,
      pushToken: token
    }
  })),

  showInstaTrackingModal: true,

  trackEvent: (eventName, amount = 1) => {
    set((state) => {
      const currentCount = state.profile.eventStats[eventName] || 0;
      const newCount = currentCount + amount;

      const newlyUnlocked = trophiesCatalog.filter(t =>
        t.triggerEvent === eventName &&
        newCount >= t.goal &&
        !state.profile.unlockedTrophies.includes(t.id)
      );

      const newlyUnlockedIds = newlyUnlocked.map(t => t.id);

      return {
        profile: {
          ...state.profile,
          eventStats: { ...state.profile.eventStats, [eventName]: newCount },
          unlockedTrophies: [...state.profile.unlockedTrophies, ...newlyUnlockedIds],
          justUnlockedTrophies: [...(state.profile.justUnlockedTrophies || []), ...newlyUnlockedIds],
          popupQueue: [...(state.profile.popupQueue || []), ...newlyUnlockedIds]
        }
      };
    });
  },

  clearJustUnlockedTrophy: (trophyId) => {
    set((state) => ({
      profile: {
        ...state.profile,
        justUnlockedTrophies: (state.profile.justUnlockedTrophies || []).filter(id => id !== trophyId)
      }
    }));
  },

  clearJustUnlockedCustomizable: (customizableId) => {
    set((state) => ({
      profile: {
        ...state.profile,
        justUnlockedCustomizables: (state.profile.justUnlockedCustomizables || []).filter(id => id !== customizableId)
      }
    }));
  },

  shiftPopupQueue: () => set((state) => {
    const newQueue = [...(state.profile.popupQueue || [])];
    newQueue.shift();
    return {
      profile: {
        ...state.profile,
        popupQueue: newQueue
      }
    };
  }),

  showLevelUpModal: false,
  setShowLevelUpModal: (visible) => set({ showLevelUpModal: visible }),

  updateProfile: (newData) => set((state) => ({
    profile: { ...state.profile, ...newData }
  })),

  disableInstaTrackingModal: () => set({ showInstaTrackingModal: false }),

  setActiveFrame: (frameId) => set((state) => ({
    profile: {
      ...state.profile,
      activeFrame: frameId
    }
  })),

  setActiveStatusBadge: (badgeId) => set((state) => ({
    profile: {
      ...state.profile,
      activeStatusBadge: badgeId
    }
  })),

  addFriend: (userId) => {
    const { profile } = get()
    if (profile.friends.includes(userId)) return
    set((state) => ({
      profile: {
        ...state.profile,
        friends: [...state.profile.friends, userId]
      }
    }))
  },

  // MVP: einseitiges Folgen – `friends` enthält die IDs der Nutzer, denen man folgt
  removeFriend: (userId) => set((state) => ({
    profile: {
      ...state.profile,
      friends: state.profile.friends.filter((id) => id !== userId)
    }
  }))
});
