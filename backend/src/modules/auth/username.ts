import { randomInt } from "node:crypto";

// Benutzernamen: 3–30 Zeichen, Kleinbuchstaben, Ziffern, Punkt, Unterstrich.
export const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

export const normalizeUsername = (raw: string): string => raw.trim().toLowerCase();

// Vorschlag aus Name oder E-Mail, falls bei der Registrierung kein Benutzername angegeben wurde.
export const suggestUsername = (name: string, email: string): string => {
  const base =
    (name || email.split("@")[0] || "user")
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9._]+/g, "")
      .slice(0, 20) || "user";
  return `${base.length >= 3 ? base : `${base}user`}${randomInt(1000, 1_000_000)}`;
};
