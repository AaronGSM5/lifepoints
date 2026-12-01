// MVP-Scope (siehe MVP-SCOPE.md im Repo-Root).
// Ausgeblendete Features bleiben im Code erhalten und werden nur aus Navigation & UI genommen.
//
// Quelle der Wahrheit ist das Backend (backend/src/config/features.ts, GET /api/v1/config).
// Die Werte hier sind nur der Fallback, falls die App das Backend beim Start nicht erreicht und
// noch keine Flags zwischengespeichert hat. Sie sollten den Backend-Defaults (= MVP) entsprechen.
// Die App lädt die Flags vor dem ersten Rendern (src/api/config/featureFlags.js); Änderungen am
// Backend greifen deshalb beim nächsten App-Start.

const isDev = typeof __DEV__ !== "undefined" && __DEV__;

export const DEFAULT_FEATURES = Object.freeze({
  // Tabs
  shop: false,

  // Tasks
  routines: false,
  quests: true,
  taskSubsteps: false,
  forYouTasks: false,
  doneTasks: false, // „Done Tasks“-Sektion im Today-Tab (heute erledigte Tasks aus dem Journal)
  taskSearch: false,
  suggestTask: false,
  heroCarousel: false,

  // Feed
  comments: false,
  postOptions: false,
  savePosts: false, // Lesezeichen – ohne „Gespeichert“-Ansicht im MVP wirkungslos
  videoPosts: false,
  feedInfiniteScroll: false, // simuliertes Nachladen der Mock-Daten
  lootGame: false,

  // Social
  communities: false,
  chat: false,
  search: false,

  // Profil & Gamification
  trophies: false,
  customizables: false,
  profileStats: false,
  onboardingGuide: false,

  // Onboarding
  onboardingSurvey: false,

  // Benachrichtigungen
  notifications: false,

  // Settings
  subscription: false,
  linkedServices: false,
  appearance: false,
  notificationSettings: false,
  clearCache: false,

  // Dev-Werkzeuge (Logo → /dev, Profil-Reset) nur im Dev-Build
  devTools: isDev
});

// Flags, die vom Build abhängen und nie vom Backend kommen
const LOCAL_FEATURES = ["devTools"];

// Aktive Flags. Aufrufer lesen sie direkt (FEATURES.shop); geändert werden sie nur über applyFeatureFlags.
export const FEATURES = { ...DEFAULT_FEATURES };

// Übernimmt Flags vom Backend. Unbekannte Namen, lokale Flags und Nicht-Boolean-Werte werden ignoriert,
// damit ein neueres Backend oder eine kaputte Antwort die App nicht durcheinanderbringt.
export const applyFeatureFlags = (remote) => {
  if (!remote || typeof remote !== "object") return [];

  const changed = [];
  for (const key of Object.keys(DEFAULT_FEATURES)) {
    if (LOCAL_FEATURES.includes(key) || typeof remote[key] !== "boolean") continue;
    if (FEATURES[key] !== remote[key]) changed.push(key);
    FEATURES[key] = remote[key];
  }
  return changed;
};

export const resetFeatureFlags = () => Object.assign(FEATURES, DEFAULT_FEATURES);

export const isFeatureEnabled = (flag) => (flag ? FEATURES[flag] !== false : true);

// Routen, die zu einem deaktivierten Feature gehören, werden im Root-Layout auf Home umgeleitet.
// Schlüssel = Pfad-Präfix (Segmente ohne Gruppen wie "(tabs)"), Wert = Feature-Flag.
export const ROUTE_FEATURES = {
  shop: "shop",
  reward: "shop",
  routine: "routines",
  community: "communities",
  mycommunity: "communities",
  chat: "chat",
  search: "search",
  feed: "videoPosts",
  trophies: "trophies",
  trophy: "trophies",
  customizables: "customizables",
  notifications: "notifications",
  survey: "onboardingSurvey",
  dev: "devTools",
  "setting/subscription": "subscription",
  "setting/linked-services": "linkedServices",
  "setting/appearance": "appearance",
  "setting/notifications": "notificationSettings"
};

export const isRouteEnabled = (segments = []) => {
  const path = segments.filter((segment) => !segment.startsWith("(")).join("/");
  if (!path) return true;

  return Object.entries(ROUTE_FEATURES).every(([prefix, flag]) => {
    const matches = path === prefix || path.startsWith(`${prefix}/`);
    return !matches || isFeatureEnabled(flag);
  });
};
