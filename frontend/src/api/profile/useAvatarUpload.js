import { useQuery } from "@tanstack/react-query";

import { createAvatarAttemptQueryOptions, createAvatarUploadQueryOptions } from "./profileOptions";

// Zuletzt gespeichertes Profilbild { uri, previousAvatar, startedAt } oder undefined (useUpdateProfile)
export const useAvatarUpload = () => useQuery(createAvatarUploadQueryOptions()).data ?? undefined;

// true, wenn in dieser App-Sitzung ein Profilbild hochgeladen und der Hinweis dazu nicht weggetippt wurde
export const useAvatarAttempt = () => useQuery(createAvatarAttemptQueryOptions()).data === true;
