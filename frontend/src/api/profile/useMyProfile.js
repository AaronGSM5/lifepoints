import { useQuery } from "@tanstack/react-query";

import { createProfileQueryOptions } from "./profileOptions";

// options: zusätzliche Query-Optionen dieses Beobachters, z. B. refetchInterval (useSyncProfile)
export const useMyProfile = (options = {}) => {
  return useQuery({ ...createProfileQueryOptions(), ...options });
};
