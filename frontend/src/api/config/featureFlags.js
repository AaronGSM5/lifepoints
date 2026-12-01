import AsyncStorage from "@react-native-async-storage/async-storage";

import { applyFeatureFlags } from "@/constants/FeatureFlags";

import { apiRequest } from "../client/api";

export const FEATURE_FLAGS_CACHE_KEY = "lifepoints.featureFlags";
const DEFAULT_TIMEOUT_MS = 3000;

// Öffentlicher Endpunkt, braucht keine Session
export const fetchFeatureFlags = async ({ signal } = {}) => {
  const data = await apiRequest("/config", { auth: false, signal });
  if (!data?.features || typeof data.features !== "object") {
    throw new Error("Antwort von /config enthält keine Feature Flags.");
  }
  return data.features;
};

const readCachedFlags = async () => {
  try {
    const raw = await AsyncStorage.getItem(FEATURE_FLAGS_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

// Lädt die Flags einmal beim App-Start, bevor die Screens rendern.
// Reihenfolge: Backend (mit Timeout) → zuletzt gespeicherte Flags → eingebaute Defaults.
// Wirft nie, damit ein nicht erreichbares Backend den Start nicht blockiert.
// Gibt die genutzte Quelle zurück: "remote", "cache" oder "defaults".
export const loadFeatureFlags = async ({ timeoutMs = DEFAULT_TIMEOUT_MS } = {}) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const remote = await fetchFeatureFlags({ signal: controller.signal });
    applyFeatureFlags(remote);
    AsyncStorage.setItem(FEATURE_FLAGS_CACHE_KEY, JSON.stringify(remote)).catch(() => {});
    return "remote";
  } catch {
    const cached = await readCachedFlags();
    if (cached) {
      applyFeatureFlags(cached);
      return "cache";
    }
    return "defaults";
  } finally {
    clearTimeout(timer);
  }
};
