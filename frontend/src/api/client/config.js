// Adressen des eigenen Backends. Expo bettet nur EXPO_PUBLIC_*-Variablen in die App ein.
export const API_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:6767/api/v1";

// better-auth läuft im selben Backend unter /api/auth (Basis ist die API-Adresse ohne /api/v1)
export const AUTH_BASE_URL = API_URL.replace(/\/api\/v1\/?$/, "");
