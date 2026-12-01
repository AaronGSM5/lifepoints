import { useCallback } from "react";

import { useQuery } from "@tanstack/react-query";

import { createConfigQueryOptions } from "./configOptions";

const EMPTY_FEATURES = {};

// Solange die Flags nicht geladen sind (oder das Backend nicht erreichbar ist),
// gilt jedes Feature als aus. Nur ein explizites `true` vom Backend schaltet frei.
export const useFeatureFlags = () => {
  const { data, isLoading, isError } = useQuery(createConfigQueryOptions());
  const features = data?.features ?? EMPTY_FEATURES;

  const isEnabled = useCallback((feature) => features[feature] === true, [features]);

  return { features, isEnabled, isLoading, isError };
};

export const useFeature = (feature) => {
  const { isEnabled } = useFeatureFlags();
  return isEnabled(feature);
};
