import { useRef } from "react";

import { useMutationState, useQueryClient } from "@tanstack/react-query";

import { getRunSync } from "./runsSync";

// Mutation-Keys aus useRunMutations: ["runs", "start"] (mit complete: true) und ["runs", "complete"]
const isCompletion = (mutation) => {
  const [, kind] = mutation.options.mutationKey || [];
  return kind === "complete" || (kind === "start" && mutation.state.variables?.complete === true);
};

const PENDING = { status: "pending", lifepoints: null };
// Kein Abschluss zu diesem completionRef bekannt (Neuladen im Web, App-Neustart, Deep-Link): kein Platzhalter,
// der nie verschwindet, sondern ein neutraler Zustand ohne Punkte
const UNKNOWN = { status: "unknown", lifepoints: null };

// Belohnung eines Abschlusses (useTaskActions → completionRef) aus dem Mutation-Cache.
// Gibt es mehrere Versuche (abgelaufene Run-ID → Insta-Abschluss), zählt der letzte.
// status: "pending" | "success" | "error" | "unknown"; lifepoints nur bei Erfolg, errorCode nur bei Fehler
// (z. B. daily_task_limit_reached, wenn der Server den Abschluss wegen des Tageslimits ablehnt).
export const useCompletionReward = (completionRef) => {
  const queryClient = useQueryClient();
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
  if (lastSeen.current.value) return lastSeen.current.value;
  // Noch keine Mutation im Cache: Platzhalter nur, wenn dieser Abschluss in dieser Sitzung noch unterwegs ist
  return getRunSync(queryClient).pendingCompletions.has(completionRef) ? PENDING : UNKNOWN;
};
