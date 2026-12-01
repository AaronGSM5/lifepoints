import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "../client/api";

export const configKeys = {
  all: ["config"]
};

// Feature Flags kommen ausschließlich vom Backend (GET /api/config).
// Öffentlich und ohne Auth, weil die App sie vor dem Login braucht.
export const createConfigQueryOptions = () => {
  return queryOptions({
    queryKey: configKeys.all,
    queryFn: async () => {
      const data = await apiRequest("/config", { auth: false, versioned: false });
      return { features: data?.features ?? {} };
    },
    staleTime: Infinity,
    retry: 1
  });
};
