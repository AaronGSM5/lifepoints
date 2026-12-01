// Zentrale Definition aller Feature Flags.
// Jedes Flag wird aus `FEATURE_<NAME>` gelesen. Nur der exakte String "true" zählt als an,
// fehlt die Variable, greift der hier explizit gesetzte Default.
// MVP und Vollversion sind derselbe Code, nur mit unterschiedlicher .env (.env.mvp / .env.dev).

type FeatureDefinition = {
  env: `FEATURE_${string}`;
  default: boolean;
  description: string;
};

export const FEATURES = {
  communities: {
    env: "FEATURE_COMMUNITIES",
    default: false,
    description: "Communities, Social-Tab und Chats"
  },
  shop: {
    env: "FEATURE_SHOP",
    default: false,
    description: "Shop und Rewards"
  },
  trophies: {
    env: "FEATURE_TROPHIES",
    default: false,
    description: "Trophäen"
  },
  customizables: {
    env: "FEATURE_CUSTOMIZABLES",
    default: false,
    description: "Customizables (Themes, App-Icons, Rahmen)"
  },
  notifications: {
    env: "FEATURE_NOTIFICATIONS",
    default: false,
    description: "In-App-Notifications und Push"
  },
  events: {
    env: "FEATURE_EVENTS",
    default: false,
    description: "Events und zeitlich limitierte Tasks"
  },
  quests: {
    env: "FEATURE_QUESTS",
    default: false,
    description: "Quests"
  },
  feed: {
    env: "FEATURE_FEED",
    default: false,
    description: "Feed und Posts"
  },
  taskSuggestions: {
    env: "FEATURE_TASK_SUGGESTIONS",
    default: false,
    description: "Eigene Tasks vorschlagen"
  }
} as const satisfies Record<string, FeatureDefinition>;

export type FeatureName = keyof typeof FEATURES;

export const FEATURE_NAMES = Object.keys(FEATURES) as FeatureName[];

export function parseFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return value.trim() === "true";
}

// Wird bei jedem Aufruf frisch aus process.env gelesen, damit Tests Flags umschalten können.
export function isFeatureEnabled(feature: FeatureName): boolean {
  const definition = FEATURES[feature];
  return parseFlag(process.env[definition.env], definition.default);
}

export function getFeatureFlags(): Record<FeatureName, boolean> {
  return Object.fromEntries(FEATURE_NAMES.map((name) => [name, isFeatureEnabled(name)])) as Record<
    FeatureName,
    boolean
  >;
}

export default { FEATURES, FEATURE_NAMES, isFeatureEnabled, getFeatureFlags };
