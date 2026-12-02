import { queryOptions } from "@tanstack/react-query";

import { apiRequest } from "../client/api";
import { mapMe } from "./profileMappers";

export const profileKeys = {
  me: ["profile", "me"]
};

// GET /me: eigenes Profil mit Fortschritt
export const createProfileQueryOptions = () =>
  queryOptions({
    queryKey: profileKeys.me,
    queryFn: async () => mapMe(await apiRequest("/me"))
  });
