import * as Haptics from "expo-haptics";

import { trophiesCatalog } from "@/constants/TrophiesCatalog";

import { getRequiredXpForNextLevel } from "../../utils/xpHelpers";

const initialUserState = {
  name: "New User",
  username: 'newuser',
  description: "",
  avatar: "",
  level: 1,
  leagueIndex: 0,
  rankIndex: 0,
  profileLp: 0,
  profileXp: 0,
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
  claimedOnboardingGuideRewards: [],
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

  addLp: (amount) => set((state) => ({
    profile: { ...state.profile, profileLp: state.profile.profileLp + amount }
  })),

  removeLp: (amount) => set((state) => ({
    profile: { ...state.profile, profileLp: state.profile.profileLp - amount }
  })),

  addExperience: (amount) => {
    const { profile } = get();
    let newXP = profile.profileXp + amount;
    let newLevel = profile.level;
    let hasLeveledUp = false;

    while (newXP >= getRequiredXpForNextLevel(newLevel)) {
      newXP -= getRequiredXpForNextLevel(newLevel);
      newLevel++;
      hasLeveledUp = true;
    }

    if (hasLeveledUp) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    set((state) => ({
      profile: {
        ...state.profile,
        level: newLevel,
        profileXp: newXP,
      },
      showLevelUpModal: hasLeveledUp ? true : state.showLevelUpModal
    }));
  },

  claimOnboardingReward: (questId, amount) => {
    const { profile, addLp } = get();
    const alreadyClaimed = profile.claimedOnboardingGuideRewards?.includes(questId);

    if (!alreadyClaimed) {
      addLp(amount);

      set((state) => ({
        profile: {
          ...state.profile,
          claimedOnboardingGuideRewards: [...(state.profile.claimedOnboardingGuideRewards || []), questId]
        }
      }));
    }
  },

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
