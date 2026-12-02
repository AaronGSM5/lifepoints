import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "../client/api";
import { profileKeys } from "../profile/profileOptions";

export const runsKeys = {
  all: ["runs"]
};

// Nach einem Abschluss ändern sich Punkte, Level und Streak im Profil
const useInvalidateAfterRun = () => {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: runsKeys.all });
    queryClient.invalidateQueries({ queryKey: profileKeys.me });
  };
};

// POST /runs: Task starten; mit complete: true sofort abschließen (Insta-Track)
export const useStartRun = () => {
  const invalidate = useInvalidateAfterRun();
  return useMutation({
    mutationFn: ({ taskId, complete = false }) =>
      apiRequest("/runs", { method: "POST", body: JSON.stringify({ taskId, complete }) }),
    onSuccess: invalidate
  });
};

// POST /runs/:id/complete
export const useCompleteRun = () => {
  const invalidate = useInvalidateAfterRun();
  return useMutation({
    mutationFn: ({ runId }) => apiRequest(`/runs/${runId}/complete`, { method: "POST", body: JSON.stringify({}) }),
    onSuccess: invalidate
  });
};
