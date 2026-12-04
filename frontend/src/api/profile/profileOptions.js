import { queryOptions } from "@tanstack/react-query";

import { mapMe } from "./profileMappers";
import { apiRequest } from "../client/api";

export const profileKeys = {
  me: ["profile", "me"]
};

// GET /me: eigenes Profil mit Fortschritt
export const createProfileQueryOptions = () =>
  queryOptions({
    queryKey: profileKeys.me,
    queryFn: async () => mapMe(await apiRequest("/me"))
  });
