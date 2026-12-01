import { FEATURE_ROUTES } from "@/constants/FeatureRoutes";

const isGroupSegment = (segment) => segment.startsWith("(") && segment.endsWith(")");

// Liefert das Feature einer Route anhand ihrer Segmente, z. B. ["(tabs)", "shop"] → "shop".
// Gruppen wie "(tabs)" werden übersprungen, maßgeblich ist das erste echte Segment.
export const getFeatureForSegments = (segments = []) => {
  const firstSegment = segments.find((segment) => !isGroupSegment(segment));
  return firstSegment ? (FEATURE_ROUTES[firstSegment] ?? null) : null;
};

export const getFeatureForRouteName = (routeName) => FEATURE_ROUTES[routeName] ?? null;

// Routen ohne Feature-Zuordnung sind immer erreichbar.
export const isRouteEnabled = (segments, isEnabled) => {
  const feature = getFeatureForSegments(segments);
  return feature === null || isEnabled(feature);
};
