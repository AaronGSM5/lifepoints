// Ordnet Routen-Segmente (expo-router) dem Feature zu, zu dem sie gehören.
// Enthält bewusst KEINE Flag-Werte: ob ein Feature an ist, kommt nur vom Backend (GET /api/config).
// Die Feature-Namen entsprechen den Keys in backend/src/config/features.ts.
export const FEATURE_ROUTES = {
  social: "communities",
  community: "communities",
  chat: "communities",
  shop: "shop",
  reward: "shop",
  trophies: "trophies",
  trophy: "trophies",
  customizables: "customizables",
  notifications: "notifications",
  feed: "feed",
  post: "feed"
};
