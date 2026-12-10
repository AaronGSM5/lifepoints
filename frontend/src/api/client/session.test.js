import AsyncStorage from "@react-native-async-storage/async-storage";

import useStore from "@/store/useStore";

import { queryClient } from "./queryClient";
import { clearLocalSession } from "./session";
import { getRunSync } from "../runs/runsSync";

jest.mock("expo-haptics", () => ({
  notificationAsync: jest.fn(),
  NotificationFeedbackType: { Success: "Success" }
}));

const initialState = useStore.getState();

// Konto A am Gerät: Profil, geladene Feed-Daten und Geräteeinstellungen (Onboarding, Insta-Track-Modal, Benachrichtigungen).
// Fortschritt, Journal, laufende Tasks, Quests und eigene Posts liegen nur im Query-Cache
// (GET /me, GET /runs, GET /quests, GET /feed), nicht im Store.
const seedAccount = () => {
  useStore.setState({
    isAuthenticated: true,
    hasCompletedOnboarding: true,
    showInstaTrackingModal: false,
    profile: {
      ...initialState.profile,
      name: "Mira",
      username: "mira.lp",
      avatar: "file:///mira.jpg",
      friends: ["user-2"],
      hasSeenNotificationPrompt: true,
      pushToken: "ExponentPushToken[abc]"
    },
    feedItems: [{ id: "feed-1" }],
    trackError: { title: "Bed Boost" }
  });
};

// Startprofil, nur die gerätebezogenen Felder aus seedAccount bleiben stehen
const deviceProfile = { ...initialState.profile, hasSeenNotificationPrompt: true, pushToken: "ExponentPushToken[abc]" };

const readPersisted = async () => JSON.parse(await AsyncStorage.getItem("lifepoints-storage")).state;

describe("clearLocalSession", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useStore.setState(initialState, true);
    queryClient.clear();
  });

  // Deckt ab: Query-Cache und Login-Status werden verworfen
  // Ablauf: Cache befüllen, eingeloggt, clearLocalSession, Cache leer und ausgeloggt
  it("clears the query cache and the login state", () => {
    seedAccount();
    queryClient.setQueryData(["profile", "me"], { username: "mira.lp" });
    queryClient.setQueryData(["runs"], [{ id: "run-1" }]);
    queryClient.setQueryData(["quests"], [{ id: "q_daily_01", collected: true }]);
    queryClient.setQueryData(["posts", "feed"], { pages: [{ posts: [{ id: "post-1" }] }] });

    clearLocalSession();

    expect(queryClient.getQueryData(["profile", "me"])).toBeUndefined();
    expect(queryClient.getQueryData(["runs"])).toBeUndefined();
    expect(queryClient.getQueryData(["quests"])).toBeUndefined();
    expect(queryClient.getQueryData(["posts", "feed"])).toBeUndefined();
    expect(useStore.getState().isAuthenticated).toBe(false);
  });

  // Deckt ab: kein Datenleck beim Kontowechsel, alle Kontodaten sind nach dem Logout weg
  // Ablauf: Konto A befüllen, clearLocalSession, Store entspricht dem Startzustand
  it("drops all account data from the store", () => {
    seedAccount();

    clearLocalSession();

    const state = useStore.getState();
    expect(state.profile).toEqual(deviceProfile);
    expect(state.feedItems).toEqual([]);
    expect(state.trackError).toBeNull();
  });

  // Deckt ab: offene Starts und Abschlüsse des alten Kontos steuern in der nächsten Session nichts mehr
  // Ablauf: Start und Abschluss vormerken, clearLocalSession, frischer Abgleich ohne Einträge
  it("drops pending starts and completions of the old account", () => {
    const sync = getRunSync(queryClient);
    sync.pendingStarts.set("task-1", Promise.resolve("run-1"));
    sync.completing.add("task-2");

    clearLocalSession();

    const next = getRunSync(queryClient);
    expect(next).not.toBe(sync);
    expect(next.pendingStarts.size).toBe(0);
    expect(next.completing.size).toBe(0);
  });

  // Deckt ab: Logout ist ein einziges Store-Update, kein Zwischenstand (eingeloggt ohne Daten) wird gerendert
  // Ablauf: Konto A befüllen, Listener anmelden, clearLocalSession, genau ein Update: ausgeloggt und ohne Kontodaten
  it("logs out and resets the account data in a single store update", () => {
    seedAccount();
    const updates = [];
    const unsubscribe = useStore.subscribe((state) => updates.push(state));

    clearLocalSession();
    unsubscribe();

    expect(updates).toHaveLength(1);
    expect(updates[0].isAuthenticated).toBe(false);
    expect(updates[0].profile).toEqual(deviceProfile);
    expect(updates[0].feedItems).toEqual([]);
  });

  // Deckt ab: Geräteeinstellungen überstehen den Logout
  // Ablauf: Einstellungen setzen, clearLocalSession, Einstellungen unverändert
  it("keeps device settings", () => {
    seedAccount();

    clearLocalSession();

    const state = useStore.getState();
    expect(state.hasCompletedOnboarding).toBe(true);
    expect(state.showInstaTrackingModal).toBe(false);
    expect(state.profile.hasSeenNotificationPrompt).toBe(true);
    expect(state.profile.pushToken).toBe("ExponentPushToken[abc]");
  });

  // Deckt ab: der Reset landet im Speicher, ein Neustart lädt keine alten Kontodaten
  // Ablauf: Konto A befüllen, clearLocalSession, gespeicherten Stand aus AsyncStorage lesen
  it("persists the reset so a restart does not bring the old account back", async () => {
    seedAccount();
    // persist schreibt asynchron; rehydrate liest den Speicher und wartet so, bis der Stand von Konto A dort liegt
    await useStore.persist.rehydrate();
    expect((await readPersisted()).profile.username).toBe("mira.lp");

    clearLocalSession();

    const persisted = await readPersisted();
    expect(persisted.profile).toEqual(deviceProfile);
    // Journal, laufende Tasks, Quests und eigene Posts werden gar nicht mehr gespeichert
    expect(persisted).not.toHaveProperty("activities");
    expect(persisted).not.toHaveProperty("activeTaskIds");
    expect(persisted).not.toHaveProperty("trackedTasks");
    expect(persisted).not.toHaveProperty("questProgress");
    expect(persisted).not.toHaveProperty("questPeriods");
    expect(persisted).not.toHaveProperty("myPosts");
    expect(persisted.isAuthenticated).toBe(false);
    expect(persisted.hasCompletedOnboarding).toBe(true);
    expect(persisted.showInstaTrackingModal).toBe(false);
  });
});

// Deckt ab: Ein gespeicherter Stand einer älteren App-Version (Journal und laufende Tasks im Store) bringt diese
// Felder nicht zurück in den Speicher; logout() setzt sie nicht mehr zurück, weil es sie nicht mehr gibt.
describe("store migration", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useStore.setState(initialState, true);
  });

  it("drops journal and tracked tasks from an old persisted state", async () => {
    await AsyncStorage.setItem(
      "lifepoints-storage",
      JSON.stringify({
        version: 0,
        state: {
          hasCompletedOnboarding: true,
          showInstaTrackingModal: false,
          activities: [{ id: "act-1", title: "Bed Boost" }],
          activeTaskIds: ["task-1"],
          completedTaskIds: ["task-2"],
          trackedTasks: { "task-1": { id: "task-1" } },
          questProgress: { "quest-1": { progress: 2, isCollected: false } },
          questPeriods: { daily: "2026-12-10", weekly: "2026-12-07" },
          myPosts: [{ id: "post-1" }]
        }
      })
    );

    await useStore.persist.rehydrate();

    const state = useStore.getState();
    expect(state).not.toHaveProperty("activities");
    expect(state).not.toHaveProperty("activeTaskIds");
    expect(state).not.toHaveProperty("completedTaskIds");
    expect(state).not.toHaveProperty("trackedTasks");
    expect(state).not.toHaveProperty("questProgress");
    expect(state).not.toHaveProperty("questPeriods");
    expect(state).not.toHaveProperty("myPosts");
    expect(state.hasCompletedOnboarding).toBe(true);
    expect(state.showInstaTrackingModal).toBe(false);
  });
});
