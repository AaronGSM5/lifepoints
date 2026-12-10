import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createFeedSlice, getFeedResetState } from './slices/createFeedSlice';
import { createProfileSlice, getProfileResetState } from './slices/createProfileSlice';
import { createQuestSlice, getQuestResetState } from './slices/createQuestSlice';
import { createUISlice } from './slices/createUISlice';

const logger = (config) => (set, get, api) => config(
  (args, replace, actionName) => {
    const prevState = get();
    set(args, replace);
    const nextState = get();

    const isTestEnvironment = process.env.NODE_ENV === 'test' || typeof jest !== 'undefined';

    if (__DEV__ && !isTestEnvironment) {
      let label = actionName;

      if (!label) {
        const changedKeys = Object.keys(nextState).filter(
          (key) => prevState[key] !== nextState[key]
        );
        label = changedKeys.length > 0
          ? `UPDATE: ${changedKeys.join(", ")}`
          : "STATE_UPDATE";
      }

      console.groupCollapsed(`🚀 Zustand ➔ [${label}] Changes:`, args);
      console.log('✅ Aktueller Zustand:', nextState);
      console.groupEnd();
    }
  },
  get,
  api
);

// Startzustand aller Kontodaten, damit ein anderes Konto am selben Gerät leer startet.
// Geräteeinstellungen bleiben erhalten: Onboarding-Status, Insta-Track-Modal, Benachrichtigungs-Abfrage und Push-Token.
// Ohne Login-Status, damit der Reset auch ohne Abmelden nutzbar ist (z. B. beim Login eines anderen Kontos).
export const getAccountResetState = (state) => ({
  trackError: null,
  ...getProfileResetState(state),
  ...getQuestResetState(),
  ...getFeedResetState()
});

const useStore = create(
  logger(
    persist(
      (set, get, api) => ({
        ...createUISlice(set, get, api),
        ...createProfileSlice(set, get, api),
        ...createQuestSlice(set, get, api),
        ...createFeedSlice(set, get, api),

        // Abmelden und alle Kontodaten verwerfen in einem einzigen set: kein Zwischenstand
        // (eingeloggt ohne Daten) wird gerendert oder gespeichert. Aufruf nur über clearLocalSession().
        logout: () => set((state) => ({ ...getAccountResetState(state), isAuthenticated: false })),
      }),
      {
        name: 'lifepoints-storage',
        storage: createJSONStorage(() => AsyncStorage),
        // Version 1: Journal und laufende Tasks liegen auf dem Server (GET /runs), nicht mehr im Store.
        // Gespeicherte Stände älterer App-Versionen verlieren diese Felder beim Laden.
        version: 1,
        migrate: (persistedState) => {
          const { activities, activeTaskIds, completedTaskIds, trackedTasks, ...rest } = persistedState || {};
          return rest;
        },
        // Bei einem Fehler meldet zustand die Hydration nie als fertig; ohne dieses Flag bliebe die App
        // auf dem Splash-Screen hängen. Die App startet dann mit den Standardwerten.
        onRehydrateStorage: () => (_state, error) => {
          if (error) {
            console.error("Gespeicherter Zustand konnte nicht geladen werden:", error);
            useStore.setState({ hydrationFailed: true });
          }
        },
        partialize: (state) => ({
          profile: state.profile,
          questProgress: state.questProgress,
          questPeriods: state.questPeriods,
          myPosts: state.myPosts,
          hasCompletedOnboarding: state.hasCompletedOnboarding,
          isAuthenticated: state.isAuthenticated,
          showInstaTrackingModal: state.showInstaTrackingModal
        }),
      }
    )
  )
);

export default useStore