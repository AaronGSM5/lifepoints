import { useMutation, useQueryClient } from "@tanstack/react-query";

import { mapMe } from "./profileMappers";
import { profileKeys } from "./profileOptions";
import { apiRequest } from "../client/api";
import { shouldRetryQuery } from "../client/queryClient";

// POST /me/onboarding: Onboarding am Konto als erledigt speichern (idempotent).
// Callbacks in den Optionen: der Onboarding-Screen ist schon weg, wenn die Antwort kommt.
// Scheitert es trotz Wiederholung, zeigt der nächste App-Start (getSession) das Onboarding noch einmal.
export const useCompleteOnboarding = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => mapMe(await apiRequest("/me/onboarding", { method: "POST", body: JSON.stringify({}) })),
    retry: shouldRetryQuery,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.me, profile);
    },
    onError: (error) => {
      console.error("Onboarding-Abschluss nicht gespeichert:", error);
    }
  });
};
