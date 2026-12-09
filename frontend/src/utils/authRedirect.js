export const HOME_ROUTE = "/(tabs)/home";
export const ONBOARDING_ROUTE = "/(onboarding)";
export const LOGIN_ROUTE = "/auth/login";

// Türsteher für den Root-Layout: liefert das Ziel einer Umleitung oder null, wenn die aktuelle Route passt.
// Eine bestehende Anmeldung hat Vorrang vor dem Onboarding: Eingeloggte sehen Onboarding und Login nie.
export const getAuthRedirect = ({ segment, hasCompletedOnboarding, isAuthenticated }) => {
  const inAuthGroup = segment === "auth";
  const inOnboardingGroup = segment === "(onboarding)";

  if (isAuthenticated) {
    return inAuthGroup || inOnboardingGroup ? HOME_ROUTE : null;
  }

  if (!hasCompletedOnboarding) {
    return inOnboardingGroup ? null : ONBOARDING_ROUTE;
  }

  return inAuthGroup ? null : LOGIN_ROUTE;
};
