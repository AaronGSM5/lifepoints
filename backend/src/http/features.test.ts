import { afterEach, describe, expect, it } from "vitest";

import { parseEnv } from "../config/env.js";
import { FEATURE_DEFAULTS } from "../config/features.js";
import { composeDeps } from "../main/compose.js";
import Media from "../modules/media/index.js";
import { API_PREFIX, buildApp } from "./app.js";
import type { App } from "./deps.js";

// Braucht keine Datenbank: der Pool verbindet sich erst bei der ersten Abfrage.
const BASE_ENV = {
  NODE_ENV: "test",
  DATABASE_URL: "postgres://unused:unused@127.0.0.1:1/unused",
  BETTER_AUTH_URL: "http://localhost:6767",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-1234",
  MEDIA_PUBLIC_URL: "http://media.test"
};

let app: App | undefined;

const start = async (extra: Record<string, string> = {}) => {
  const env = parseEnv({ ...BASE_ENV, ...extra });
  const deps = composeDeps(env, { send: async () => undefined, storage: Media.createMemoryStorage() });
  app = await buildApp(deps);
  return app;
};

afterEach(async () => {
  await app?.close();
  app = undefined;
});

describe("GET /api/v1/config", () => {
  it("liefert die Flags ohne Anmeldung", async () => {
    const res = await (await start()).inject({ method: "GET", url: `${API_PREFIX}/config` });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ features: FEATURE_DEFAULTS });
  });

  it("spiegelt die Umgebung wider", async () => {
    const res = await (await start({ FEATURE_SHOP: "true" })).inject({ method: "GET", url: `${API_PREFIX}/config` });
    expect(res.json().features.shop).toBe(true);
  });
});

describe("Routen hinter Feature Flags", () => {
  it("registriert die Quest-Routen nur, wenn das Flag an ist", async () => {
    // Ohne Session antwortet eine vorhandene Route mit 401, eine nicht registrierte mit 404
    const on = await (await start({ FEATURE_QUESTS: "true" })).inject({ method: "GET", url: `${API_PREFIX}/quests` });
    expect(on.statusCode).toBe(401);
    await app?.close();

    const off = await (await start({ FEATURE_QUESTS: "false" })).inject({ method: "GET", url: `${API_PREFIX}/quests` });
    expect(off.statusCode).toBe(404);
  });

  it("lässt die übrigen Routen unberührt", async () => {
    const res = await (await start({ FEATURE_QUESTS: "false" })).inject({ method: "GET", url: `${API_PREFIX}/tasks` });
    expect(res.statusCode).toBe(401);
  });
});

describe("parseEnv", () => {
  it("verweigert den Start bei ungültigen Flag-Werten", () => {
    expect(() => parseEnv({ ...BASE_ENV, FEATURE_QUESTS: "yes" })).toThrow(/FEATURE_QUESTS/);
  });
});
