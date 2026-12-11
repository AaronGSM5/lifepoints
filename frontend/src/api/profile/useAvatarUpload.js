import { useQuery } from "@tanstack/react-query";

import { createAvatarUploadQueryOptions } from "./profileOptions";

// Zuletzt gespeichertes Profilbild { uri, previousAvatar, startedAt } oder undefined (useUpdateProfile)
export const useAvatarUpload = () => useQuery(createAvatarUploadQueryOptions()).data ?? undefined;
