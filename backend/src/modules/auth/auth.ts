import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { username } from "better-auth/plugins";

import type { Env } from "../../config/env.js";
import type { Database } from "../../db/client.js";
import { newId } from "../../lib/ids.js";
import Email from "../email/index.js";
import * as schema from "./schema.js";
import { normalizeUsername, suggestUsername, USERNAME_RE } from "./username.js";

export type AuthDeps = {
  readonly env: Env;
  readonly database: Database;
  readonly sendEmail: (to: string, mail: { subject: string; html: string; text: string }) => Promise<void>;
  // Beim Löschen eines Kontos: Dateien des Users sammeln (vor dem Löschen) und danach entfernen lassen
  readonly collectUserFiles: (userId: string) => Promise<readonly string[]>;
  readonly deleteFiles: (keys: readonly string[]) => Promise<void>;
};

const passwordReused = () =>
  APIError.from("BAD_REQUEST", {
    code: "PASSWORD_REUSED",
    message: "The new password must differ from the current one."
  });

// better-auth übernimmt Passwort-Hashing, Sessions, E-Mail-Bestätigung, Passwort-Reset, OAuth und Rate Limits.
// Die Konten liegen in unserer eigenen Postgres-Datenbank (Tabellen in ./schema.ts).
export const createAuth = (deps: AuthDeps) => {
  const { env } = deps;
  const pendingDeletions = new Map<string, readonly string[]>();

  return betterAuth({
    appName: "LifePoints",
    baseURL: env.BETTER_AUTH_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(deps.database.db, { provider: "pg", schema, usePlural: true }),
    trustedOrigins: [
      env.APP_SCHEME,
      ...env.TRUSTED_ORIGINS,
      // Expo Go und Dev-Clients nutzen exp:// als Origin
      ...(env.NODE_ENV === "production" ? [] : ["exp://", "http://localhost:8081"])
    ],
    advanced: {
      database: { generateId: () => newId() },
      // Wird in http.ts aus request.ip gesetzt und überschreibt jeden vom Client gesendeten Wert
      ipAddress: { ipAddressHeaders: ["x-lifepoints-client-ip"] }
    },
    // Profiländerungen laufen über PATCH /api/v1/me (Prüfung von Benutzername, Texten und Avatar-Upload).
    // better-auths eigener Endpunkt würde beliebige Bild-URLs ungeprüft übernehmen.
    disabledPaths: ["/update-user"],
    rateLimit: { enabled: env.NODE_ENV !== "test", window: 60, max: 100 },
    hooks: {
      // Registrierung: bereits registrierte E-Mail klar melden. better-auth antwortet sonst (wegen requireEmailVerification)
      // still mit Erfolg, um nicht zu verraten, welche Adressen existieren; der User wartet dann vergeblich
      // auf eine Bestätigungsmail. Bewusste Entscheidung: die Registrierung verrät das, der Login bleibt neutral.
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-up/email") {
          const email: unknown = ctx.body?.email;
          if (typeof email !== "string") return;
          if (await ctx.context.internalAdapter.findUserByEmail(email.toLowerCase())) {
            throw APIError.from("UNPROCESSABLE_ENTITY", {
              code: "USER_ALREADY_EXISTS",
              message: "User already exists."
            });
          }
          return;
        }

        // Passwort ändern (eingeloggt, Einstellungen): das neue Passwort muss sich vom aktuellen unterscheiden.
        // Ob das aktuelle Passwort stimmt, prüft better-auth danach selbst.
        if (ctx.path === "/change-password") {
          const { currentPassword, newPassword }: { currentPassword?: unknown; newPassword?: unknown } = ctx.body ?? {};
          if (typeof currentPassword === "string" && currentPassword === newPassword) throw passwordReused();
          return;
        }

        // Passwort-Reset: das bisherige Passwort darf nicht wieder gesetzt werden.
        // Ungültige Tokens oder Eingaben prüft better-auth danach selbst.
        // Achtung: Der Schlüssel `reset-password:<token>` ist ein internes Detail von better-auth (Stand 1.7.29,
        // Version deshalb in package.json gepinnt). Ändert er sich, greift dieser Check nicht mehr; der
        // Integrationstest „lehnt beim Passwort-Reset das bisherige Passwort ab“ schlägt dann fehl.
        if (ctx.path === "/reset-password") {
          const newPassword: unknown = ctx.body?.newPassword;
          const token: unknown = ctx.body?.token ?? ctx.query?.token;
          if (typeof newPassword !== "string" || typeof token !== "string") return;
          const verification = await ctx.context.internalAdapter.findVerificationValue(`reset-password:${token}`);
          if (!verification || verification.expiresAt < new Date()) return;
          const account = await ctx.context.internalAdapter.findCredentialAccount(verification.value);
          if (!account?.password) return;
          if (await ctx.context.password.verify({ hash: account.password, password: newPassword })) {
            throw passwordReused();
          }
        }
      })
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      sendResetPassword: async ({ user, url }) => {
        await deps.sendEmail(
          user.email,
          Email.resetPasswordMail(user.name, url, (user as { language?: string }).language)
        );
      },
      revokeSessionsOnPasswordReset: true
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await deps.sendEmail(
          user.email,
          Email.verificationMail(user.name, url, (user as { language?: string }).language)
        );
      }
    },
    socialProviders: {
      ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
        : {}),
      // Wer auf iOS Google-Login anbietet, muss auch Apple-Login anbieten.
      ...(env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET
        ? {
            apple: {
              clientId: env.APPLE_CLIENT_ID,
              clientSecret: env.APPLE_CLIENT_SECRET,
              ...(env.APPLE_APP_BUNDLE_IDENTIFIER ? { appBundleIdentifier: env.APPLE_APP_BUNDLE_IDENTIFIER } : {})
            }
          }
        : {})
    },
    user: {
      // Nur lesbar über better-auth; geändert werden sie über PATCH /me bzw. POST /me/onboarding (Modul users).
      // onboardingCompletedAt kommt so schon mit Login und getSession in die App, ohne extra Request.
      additionalFields: {
        timezone: { type: "string", required: false, input: false },
        language: { type: "string", required: false, input: false },
        onboardingCompletedAt: { type: "date", required: false, input: false }
      },
      deleteUser: {
        // Pflicht für die App Stores. Medien-Dateien räumt der worker danach auf.
        enabled: true,
        beforeDelete: async (user) => {
          pendingDeletions.set(user.id, await deps.collectUserFiles(user.id));
        },
        afterDelete: async (user) => {
          const keys = pendingDeletions.get(user.id) ?? [];
          pendingDeletions.delete(user.id);
          if (keys.length > 0) await deps.deleteFiles(keys);
        }
      }
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user, ctx) => {
            // Bei E-Mail-Registrierung kein frei wählbares Profilbild (nur über den geprüften Upload)
            const image = ctx?.path === "/sign-up/email" ? null : user.image;
            const given = (user as { username?: string | null }).username;
            const name = given ? normalizeUsername(given) : suggestUsername(user.name, user.email);
            return {
              data: {
                ...user,
                image,
                username: name,
                displayUsername: (user as { displayUsername?: string }).displayUsername ?? name
              }
            };
          }
        }
      }
    },
    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 30,
        usernameValidator: (value) => USERNAME_RE.test(normalizeUsername(value))
      }),
      expo()
    ]
  });
};

export type Auth = ReturnType<typeof createAuth>;
