import { z } from "zod";

// Feature Flags für MVP und Vollversion: derselbe Code, nur eine andere Umgebung (.env.mvp / .env.full).
// Das Backend ist die Quelle der Wahrheit. Die App holt die Werte über GET /api/v1/config und
// fällt nur offline auf ihre eingebauten Defaults zurück (frontend/src/constants/FeatureFlags.js).
// Die Namen müssen mit den Schlüsseln in FeatureFlags.js übereinstimmen.
// Jedes Flag lässt sich über FEATURE_<NAME_IN_SNAKE_CASE> setzen, z. B. FEATURE_TASK_SUBSTEPS=true.
// Fehlt die Variable, gilt der Default hier (= MVP-Umfang, siehe MVP-SCOPE.md).

export const FEATURE_DEFAULTS = {
  // Tabs
  shop: false,

  // Tasks
  routines: false,
  quests: true,
  taskSubsteps: false,
  forYouTasks: false,
  doneTasks: false,
  taskSearch: false,
  suggestTask: false,
  heroCarousel: false,

  // Feed
  comments: false,
  postOptions: false,
  savePosts: false,
  videoPosts: false,
  feedInfiniteScroll: false,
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
  clearCache: false
} as const satisfies Record<string, boolean>;

export type FeatureName = keyof typeof FEATURE_DEFAULTS;
export type FeatureFlags = Readonly<Record<FeatureName, boolean>>;

export const FEATURE_NAMES = Object.keys(FEATURE_DEFAULTS) as FeatureName[];

// taskSubsteps → FEATURE_TASK_SUBSTEPS
export const featureEnvName = (name: FeatureName): string =>
  `FEATURE_${name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase()}`;

const flag = (fallback: boolean) =>
  z
    .enum(["true", "false", "1", "0", ""])
    .optional()
    .transform((v) => (v === undefined || v === "" ? fallback : v === "true" || v === "1"));

const FeaturesSchema = z.object(
  Object.fromEntries(FEATURE_NAMES.map((name) => [featureEnvName(name), flag(FEATURE_DEFAULTS[name])]))
);

// Wird von parseEnv aufgerufen, damit ein Tippfehler (FEATURE_SHOP=ja) den Start verhindert.
export const parseFeatures = (source: NodeJS.ProcessEnv): { features: FeatureFlags; issues: string[] } => {
  const result = FeaturesSchema.safeParse(source);
  if (!result.success) {
    return {
      features: FEATURE_DEFAULTS,
      issues: result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    };
  }
  const values = result.data as Record<string, boolean>;
  const features = Object.fromEntries(FEATURE_NAMES.map((name) => [name, values[featureEnvName(name)]!]));
  return { features: Object.freeze(features) as FeatureFlags, issues: [] };
};
