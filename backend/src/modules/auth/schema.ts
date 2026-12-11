import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Tabellen von better-auth (users, sessions, accounts, verifications), ergänzt um die LifePoints-Felder am User.
// better-auth kennt nur seine eigenen Felder; alle weiteren Spalten haben Defaults und werden von unseren Modulen geschrieben.

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
};

export const users = pgTable(
  "users",
  {
    id: uuid().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean().notNull().default(false),
    image: text(),
    // username-Plugin von better-auth: `username` ist normalisiert (klein), `displayUsername` wie eingegeben.
    username: text().unique(),
    displayUsername: text(),

    // Profil (Modul users)
    bio: text().notNull().default(""),
    timezone: text().notNull().default("Europe/Berlin"),
    language: text().notNull().default("de"),
    avatarMediaId: uuid(),
    // Onboarding nach dem ersten Login erledigt (Modul users); null = neues Konto, die App zeigt die Einführung
    onboardingCompletedAt: timestamp({ withTimezone: true }),

    // Zwischengespeicherte Summen des Punkte-Ledgers (nur Modul points schreibt sie)
    lifepoints: integer().notNull().default(0),
    totalEarnedLifepoints: integer().notNull().default(0),
    seasonLifepoints: integer().notNull().default(0),

    // Streak (Modul progression): Datum in der Zeitzone des Users
    streakCount: integer().notNull().default(0),
    lastStreakDay: date({ mode: "string" }),

    ...timestamps
  },
  (t) => [
    check("users_lifepoints_non_negative", sql`${t.lifepoints} >= 0`),
    check("users_total_earned_non_negative", sql`${t.totalEarnedLifepoints} >= 0`),
    check("users_season_non_negative", sql`${t.seasonLifepoints} >= 0`),
    check("users_streak_non_negative", sql`${t.streakCount} >= 0`),
    check("users_language_valid", sql`${t.language} in ('de', 'en')`),
    check("users_bio_length", sql`char_length(${t.bio}) <= 300`),
    // Teilwortsuche nach Name oder Benutzername (pg_trgm)
    index("users_username_trgm_idx").using("gin", sql`${t.username} gin_trgm_ops`),
    index("users_name_trgm_idx").using("gin", sql`${t.name} gin_trgm_ops`)
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid().primaryKey(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    token: text().notNull().unique(),
    ipAddress: text(),
    userAgent: text(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ...timestamps
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)]
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp({ withTimezone: true }),
    refreshTokenExpiresAt: timestamp({ withTimezone: true }),
    scope: text(),
    password: text(),
    ...timestamps
  },
  (t) => [index("accounts_user_id_idx").on(t.userId)]
);

export const verifications = pgTable(
  "verifications",
  {
    id: uuid().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    ...timestamps
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)]
);
