import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { FEATURE_DEFAULTS, FEATURE_NAMES, featureEnvName, parseFeatures } from "./features.js";

describe("featureEnvName", () => {
  it("leitet den Variablennamen aus dem Flag ab", () => {
    expect(featureEnvName("shop")).toBe("FEATURE_SHOP");
    expect(featureEnvName("taskSubsteps")).toBe("FEATURE_TASK_SUBSTEPS");
    expect(featureEnvName("feedInfiniteScroll")).toBe("FEATURE_FEED_INFINITE_SCROLL");
  });

  it("vergibt keinen Namen doppelt", () => {
    expect(new Set(FEATURE_NAMES.map(featureEnvName)).size).toBe(FEATURE_NAMES.length);
  });
});

describe("parseFeatures", () => {
  it("nutzt ohne Variablen den MVP-Umfang", () => {
    const { features, issues } = parseFeatures({});
    expect(issues).toEqual([]);
    expect(features).toEqual(FEATURE_DEFAULTS);
    expect(features.quests).toBe(true);
    expect(features.shop).toBe(false);
  });

  it("überschreibt Flags per Umgebungsvariable", () => {
    const { features } = parseFeatures({ FEATURE_SHOP: "true", FEATURE_QUESTS: "0", FEATURE_TASK_SUBSTEPS: "1" });
    expect(features.shop).toBe(true);
    expect(features.quests).toBe(false);
    expect(features.taskSubsteps).toBe(true);
  });

  it("behandelt leere Werte wie fehlende", () => {
    expect(parseFeatures({ FEATURE_QUESTS: "" }).features.quests).toBe(true);
  });

  it("meldet ungültige Werte statt sie still als false zu lesen", () => {
    const { issues } = parseFeatures({ FEATURE_SHOP: "ja" });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("FEATURE_SHOP");
  });
});

describe("features.full.env", () => {
  it("schaltet jedes Flag an", async () => {
    const text = await readFile(new URL("../../features.full.env", import.meta.url), "utf8");
    const source = Object.fromEntries(
      text
        .split("\n")
        .filter((line) => line.startsWith("FEATURE_"))
        .map((line) => line.split("=") as [string, string])
    );
    const { features, issues } = parseFeatures(source);
    expect(issues).toEqual([]);
    expect(Object.values(features).every(Boolean)).toBe(true);
  });
});
