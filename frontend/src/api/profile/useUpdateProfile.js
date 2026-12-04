import { useMutation, useQueryClient } from "@tanstack/react-query";

import { mapMe, toUpdateMeBody } from "./profileMappers";
import { profileKeys } from "./profileOptions";
import { apiRequest } from "../client/api";

// PATCH /me: Name, Benutzername und Bio
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData) =>
      mapMe(await apiRequest("/me", { method: "PATCH", body: JSON.stringify(toUpdateMeBody(formData)) })),
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.me, profile);
    }
  });
};
