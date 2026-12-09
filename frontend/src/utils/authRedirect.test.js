import { getAuthRedirect, HOME_ROUTE, LOGIN_ROUTE, ONBOARDING_ROUTE } from "./authRedirect";

describe("getAuthRedirect", () => {
  describe("eingeloggt", () => {
    const base = { isAuthenticated: true, hasCompletedOnboarding: true };

    it("leitet vom Onboarding ('/') auf Home um", () => {
      expect(getAuthRedirect({ ...base, segment: "(onboarding)" })).toBe(HOME_ROUTE);
    });

    it("leitet aus dem Auth-Bereich auf Home um", () => {
      expect(getAuthRedirect({ ...base, segment: "auth" })).toBe(HOME_ROUTE);
    });

    it("lässt App-Routen in Ruhe", () => {
      expect(getAuthRedirect({ ...base, segment: "(tabs)" })).toBeNull();
      expect(getAuthRedirect({ ...base, segment: "setting" })).toBeNull();
    });

    it("leitet auch ohne Onboarding-Flag auf Home statt ins Onboarding", () => {
      expect(
        getAuthRedirect({ isAuthenticated: true, hasCompletedOnboarding: false, segment: "(onboarding)" })
      ).toBe(HOME_ROUTE);
      expect(
        getAuthRedirect({ isAuthenticated: true, hasCompletedOnboarding: false, segment: "(tabs)" })
      ).toBeNull();
    });
  });

  describe("nicht eingeloggt", () => {
    it("schickt ohne abgeschlossenes Onboarding ins Onboarding", () => {
      const base = { isAuthenticated: false, hasCompletedOnboarding: false };
      expect(getAuthRedirect({ ...base, segment: "(tabs)" })).toBe(ONBOARDING_ROUTE);
      expect(getAuthRedirect({ ...base, segment: "auth" })).toBe(ONBOARDING_ROUTE);
      expect(getAuthRedirect({ ...base, segment: "(onboarding)" })).toBeNull();
    });

    it("schickt nach dem Onboarding zum Login", () => {
      const base = { isAuthenticated: false, hasCompletedOnboarding: true };
      expect(getAuthRedirect({ ...base, segment: "(onboarding)" })).toBe(LOGIN_ROUTE);
      expect(getAuthRedirect({ ...base, segment: "(tabs)" })).toBe(LOGIN_ROUTE);
      expect(getAuthRedirect({ ...base, segment: "auth" })).toBeNull();
    });
  });
});
