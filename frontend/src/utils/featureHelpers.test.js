import { getFeatureForRouteName, getFeatureForSegments, isRouteEnabled } from "./featureHelpers";

describe("featureHelpers", () => {
  describe("getFeatureForSegments", () => {
    it("überspringt Gruppen-Segmente", () => {
      expect(getFeatureForSegments(["(tabs)", "shop"])).toBe("shop");
      expect(getFeatureForSegments(["(tabs)", "social"])).toBe("communities");
    });

    it("nutzt das erste echte Segment bei verschachtelten Routen", () => {
      expect(getFeatureForSegments(["community", "[id]", "chat"])).toBe("communities");
      expect(getFeatureForSegments(["trophy", "[id]"])).toBe("trophies");
      expect(getFeatureForSegments(["post", "create"])).toBe("feed");
    });

    it("liefert null für Routen ohne Feature", () => {
      expect(getFeatureForSegments(["(tabs)", "home"])).toBeNull();
      expect(getFeatureForSegments(["setting", "notifications"])).toBeNull();
      expect(getFeatureForSegments([])).toBeNull();
      expect(getFeatureForSegments()).toBeNull();
    });
  });

  it("getFeatureForRouteName mappt Tab-Namen", () => {
    expect(getFeatureForRouteName("shop")).toBe("shop");
    expect(getFeatureForRouteName("home")).toBeNull();
  });

  describe("isRouteEnabled", () => {
    const isEnabled = (feature) => feature === "shop";

    it("sperrt Routen deaktivierter Features", () => {
      expect(isRouteEnabled(["(tabs)", "social"], isEnabled)).toBe(false);
    });

    it("lässt Routen aktiver Features und ohne Feature durch", () => {
      expect(isRouteEnabled(["(tabs)", "shop"], isEnabled)).toBe(true);
      expect(isRouteEnabled(["(tabs)", "home"], isEnabled)).toBe(true);
    });
  });
});
