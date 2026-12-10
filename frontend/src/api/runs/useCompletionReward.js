import { useRef } from "react";

import { useMutationState } from "@tanstack/react-query";

// Mutation-Keys aus useRunMutations: ["runs", "start"] (mit complete: true) und ["runs", "complete"]
const isCompletion = (mutation) => {
  const [, kind] = mutation.options.mutationKey || [];
  return kind === "complete" || (kind === "start" && mutation.state.variables?.complete === true);
};

const PENDING = { status: "pending", lifepoints: null };

// Belohnung eines Abschlusses (useTaskActions → completionRef) aus dem Mutation-Cache.
// Gibt es mehrere Versuche (abgelaufene Run-ID → Insta-Abschluss), zählt der letzte.
// status: "pending" | "success" | "error"; lifepoints nur bei Erfolg, errorCode nur bei Fehler
// (z. B. daily_task_limit_reached, wenn der Server den Abschluss wegen des Tageslimits ablehnt).
export const useCompletionReward = (completionRef) => {
  const attempts = useMutationState({
    filters: {
      predicate: (mutation) =>
        Boolean(completionRef) && isCompletion(mutation) && mutation.state.variables?.completionRef === completionRef
    },
    select: (mutation) => ({
      status: mutation.state.status,
      lifepoints: mutation.state.data?.reward?.lifepoints ?? null,
      errorCode: mutation.state.error?.code
    })
  });

  // Zuletzt gesehener Stand: TanStack räumt Mutationen ohne Beobachter nach gcTime (5 min) weg.
  // Bleibt der Erfolgsscreen so lange offen, soll er nicht wieder auf "pending" springen.
  const lastSeen = useRef({ completionRef: undefined, value: null });
  if (lastSeen.current.completionRef !== completionRef) {
    lastSeen.current = { completionRef, value: null };
  }
  const latest = attempts[attempts.length - 1];
  if (latest) lastSeen.current.value = latest;

  if (!completionRef) return null;
  // Noch keine Mutation im Cache: der Aufruf ist gerade erst unterwegs
  return lastSeen.current.value ?? PENDING;
};
