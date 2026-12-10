import { useMutationState } from "@tanstack/react-query";

// Mutation-Keys aus useRunMutations: ["runs", "start"] (mit complete: true) und ["runs", "complete"]
const isCompletion = (mutation) => {
  const [, kind] = mutation.options.mutationKey || [];
  return kind === "complete" || (kind === "start" && mutation.state.variables?.complete === true);
};

// Belohnung eines Abschlusses (useTaskActions → completionRef) aus dem Mutation-Cache.
// Gibt es mehrere Versuche (abgelaufene Run-ID → Insta-Abschluss), zählt der letzte.
// status: "pending" | "success" | "error"; lifepoints nur bei Erfolg.
export const useCompletionReward = (completionRef) => {
  const attempts = useMutationState({
    filters: {
      predicate: (mutation) =>
        Boolean(completionRef) && isCompletion(mutation) && mutation.state.variables?.completionRef === completionRef
    },
    select: (mutation) => ({
      status: mutation.state.status,
      lifepoints: mutation.state.data?.reward?.lifepoints ?? null
    })
  });

  if (!completionRef) return null;
  // Noch keine Mutation im Cache: der Aufruf ist gerade erst unterwegs
  return attempts[attempts.length - 1] ?? { status: "pending", lifepoints: null };
};
