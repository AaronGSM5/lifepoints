import assert from "node:assert/strict";
import { Server } from "node:http";
import { AddressInfo } from "node:net";
import { after, afterEach, before, describe, it, mock } from "node:test";

import { FEATURE_NAMES, FEATURES, FeatureName } from "@/config/features.js";
import { createApp } from "@/createApp.js";
import CommunityServices from "@/services/community.services.js";

// Jede Route, die hinter requireFeature liegt. Neue geflaggte Routen hier eintragen.
// `setup` ersetzt DB-Zugriffe, damit die Route im "an"-Fall ohne MongoDB antwortet.
type FlaggedRoute = {
  feature: FeatureName;
  method: "GET" | "POST";
  path: string;
  setup?: () => void;
};

const FLAGGED_ROUTES: FlaggedRoute[] = [
  {
    feature: "communities",
    method: "GET",
    path: "/api/v1/communities/rails",
    setup: () => mock.method(CommunityServices, "getPaginatedCommunityRails", async () => ({ data: [] }))
  },
  {
    feature: "communities",
    method: "GET",
    path: "/api/v1/communities/categories",
    setup: () => mock.method(CommunityServices, "getCommunityCategories", async () => [])
  },
  {
    feature: "communities",
    method: "GET",
    path: "/api/v1/communities/detail/abc",
    setup: () => mock.method(CommunityServices, "getOneCommunity", async () => ({ _id: "abc" }))
  },
  { feature: "shop", method: "GET", path: "/api/v1/pages/shop" },
  { feature: "trophies", method: "GET", path: "/api/v1/pages/trophies" },
  { feature: "customizables", method: "GET", path: "/api/v1/pages/customizables" },
  { feature: "notifications", method: "GET", path: "/api/v1/notifications" },
  { feature: "events", method: "GET", path: "/api/v1/tasks/limited" },
  { feature: "taskSuggestions", method: "POST", path: "/api/v1/tasks/suggest" }
];

const originalEnv = { ...process.env };
let server: Server;
let baseUrl: string;

const setFlag = (feature: FeatureName, value: "true" | "false") => {
  process.env[FEATURES[feature].env] = value;
};

const request = (method: string, path: string) => fetch(`${baseUrl}${path}`, { method });

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

afterEach(() => {
  mock.restoreAll();
  process.env = { ...originalEnv };
});

describe("geflaggte Routen", () => {
  for (const route of FLAGGED_ROUTES) {
    const label = `${route.method} ${route.path} [${route.feature}]`;

    it(`${label} liefert 404, wenn das Flag false ist`, async () => {
      route.setup?.();
      setFlag(route.feature, "false");

      const res = await request(route.method, route.path);

      assert.equal(res.status, 404);
    });

    it(`${label} funktioniert, wenn das Flag true ist`, async () => {
      route.setup?.();
      setFlag(route.feature, "true");

      const res = await request(route.method, route.path);

      assert.equal(res.status, 200);
    });
  }

  it("deaktiviert nur das eigene Feature", async () => {
    for (const name of FEATURE_NAMES) setFlag(name, "true");
    setFlag("shop", "false");

    assert.equal((await request("GET", "/api/v1/pages/shop")).status, 404);
    assert.equal((await request("GET", "/api/v1/pages/trophies")).status, 200);
  });
});

describe("GET /api/config", () => {
  it("liefert alle Flags mit ihrem aktuellen Wert", async () => {
    for (const name of FEATURE_NAMES) setFlag(name, "true");
    setFlag("shop", "false");

    const res = await request("GET", "/api/config");
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(body.features).sort(), [...FEATURE_NAMES].sort());
    assert.equal(body.features.shop, false);
    assert.equal(body.features.communities, true);
  });

  it("ist ohne Auth erreichbar, auch wenn alle Features aus sind", async () => {
    for (const name of FEATURE_NAMES) setFlag(name, "false");

    const res = await request("GET", "/api/config");

    assert.equal(res.status, 200);
  });
});

describe("Nebeneffekte", () => {
  it("/bootstrap meldet Notifications nur, wenn das Feature an ist", async () => {
    setFlag("notifications", "false");
    assert.equal((await (await request("GET", "/api/v1/bootstrap")).json()).notifications, false);

    setFlag("notifications", "true");
    assert.equal((await (await request("GET", "/api/v1/bootstrap")).json()).notifications, true);
  });
});
