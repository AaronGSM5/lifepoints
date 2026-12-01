import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { FEATURE_NAMES, FEATURES, getFeatureFlags, isFeatureEnabled, parseFlag } from "@/config/features.js";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("parseFlag", () => {
  it("zählt nur exakt 'true' als an", () => {
    assert.equal(parseFlag("true", false), true);
    assert.equal(parseFlag(" true ", false), true);
    assert.equal(parseFlag("TRUE", true), false);
    assert.equal(parseFlag("1", true), false);
    assert.equal(parseFlag("yes", true), false);
    assert.equal(parseFlag("false", true), false);
  });

  it("nutzt den Default, wenn die Variable fehlt oder leer ist", () => {
    assert.equal(parseFlag(undefined, true), true);
    assert.equal(parseFlag(undefined, false), false);
    assert.equal(parseFlag("", true), true);
  });
});

describe("Feature-Definitionen", () => {
  it("liest jedes Flag aus FEATURE_<NAME>", () => {
    for (const name of FEATURE_NAMES) {
      assert.match(FEATURES[name].env, /^FEATURE_[A-Z0-9_]+$/);
    }
  });

  it("hat keine doppelten Env-Variablen", () => {
    const envs = FEATURE_NAMES.map((name) => FEATURES[name].env);
    assert.equal(new Set(envs).size, envs.length);
  });

  it("isFeatureEnabled folgt der Env-Variable und sonst dem Default", () => {
    for (const name of FEATURE_NAMES) {
      delete process.env[FEATURES[name].env];
      assert.equal(isFeatureEnabled(name), FEATURES[name].default);

      process.env[FEATURES[name].env] = "true";
      assert.equal(isFeatureEnabled(name), true);

      process.env[FEATURES[name].env] = "false";
      assert.equal(isFeatureEnabled(name), false);
    }
  });

  it("getFeatureFlags liefert alle Flags", () => {
    assert.deepEqual(Object.keys(getFeatureFlags()).sort(), [...FEATURE_NAMES].sort());
  });
});
