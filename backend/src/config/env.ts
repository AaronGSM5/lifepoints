import { z } from "zod";

import { type FeatureFlags, parseFeatures } from "./features.js";

// Alle Umgebungsvariablen werden einmal beim Start geprüft. Fehlt etwas Pflichtiges, startet der Prozess nicht.
const bool = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1")
  .default(false);

const optional = z
  .string()
  .optional()
  .transform((v) => (v === "" ? undefined : v));

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  PORT: z.coerce.number().int().positive().default(6767),
  HOST: z.string().default("0.0.0.0"),

  DATABASE_URL: z.string().url(),
  DATABASE_POOL_SIZE: z.coerce.number().int().positive().default(10),

  // Öffentliche Basis-URL des Backends (für Links in E-Mails und OAuth-Callbacks).
  BETTER_AUTH_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  APP_SCHEME: z.string().default("lifepoints://"),
  TRUSTED_ORIGINS: z
    .string()
    .default("")
    .transform((v) =>
      v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    ),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  APPLE_CLIENT_ID: optional,
  APPLE_CLIENT_SECRET: optional,
  APPLE_APP_BUNDLE_IDENTIFIER: optional,

  SMTP_URL: z.string().default("smtp://localhost:1025"),
  MAIL_FROM: z.string().default("LifePoints <no-reply@lifepoints.app>"),

  S3_ENDPOINT: optional,
  // Adresse, unter der die App den Speicher erreicht (lokal: localhost statt Docker-Hostname).
  S3_PUBLIC_ENDPOINT: optional,
  S3_REGION: z.string().default("eu-central-1"),
  S3_BUCKET: z.string().default("lifepoints-media"),
  S3_ACCESS_KEY_ID: z.string().default("minioadmin"),
  S3_SECRET_ACCESS_KEY: z.string().default("minioadmin"),
  S3_FORCE_PATH_STYLE: bool,
  // Basis-URL für ausgelieferte Medien (CDN). Lokal: MinIO-Bucket-URL.
  MEDIA_PUBLIC_URL: z.string().url(),

  OPENAI_API_KEY: optional,
  POSTHOG_KEY: optional,
  POSTHOG_HOST: z.string().url().default("https://eu.i.posthog.com")
});

export type Env = Readonly<z.infer<typeof EnvSchema> & { features: FeatureFlags }>;

export const parseEnv = (source: NodeJS.ProcessEnv): Env => {
  const result = EnvSchema.safeParse(source);
  const features = parseFeatures(source);
  const issues = [
    ...(result.success ? [] : result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)),
    ...features.issues
  ];
  if (!result.success || issues.length > 0) {
    throw new Error(`Ungültige Umgebungsvariablen:\n${issues.map((i) => `  ${i}`).join("\n")}`);
  }
  return Object.freeze({ ...result.data, features: features.features });
};
