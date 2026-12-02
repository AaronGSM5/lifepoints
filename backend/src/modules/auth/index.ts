// Öffentliche Schnittstelle des Moduls auth.
import { createAuth } from "./auth.js";
import { markEmailVerified } from "./dev.js";
import { createRequireUser, registerAuthHandler } from "./http.js";
import { normalizeUsername, suggestUsername, USERNAME_RE } from "./username.js";

export type { Auth, AuthDeps } from "./auth.js";
export type { VerifiedUser } from "./dev.js";
export type { CurrentUser } from "./http.js";

export default {
  createAuth,
  createRequireUser,
  registerAuthHandler,
  normalizeUsername,
  suggestUsername,
  USERNAME_RE,
  markEmailVerified
};
