// Abgleich zwischen Tracken und Abschließen desselben Tasks, je QueryClient (Tests bauen eigene Clients).
// - pendingStarts: Task-ID → Promise der Run-ID eines laufenden POST /runs (null, wenn der Start fehlschlug).
//   Ein Abschluss wartet darauf, statt parallel einen zweiten POST /runs zu schicken.
// - completing: Task-IDs, deren Abschluss unterwegs ist. Die Antwort auf den Start lädt dann nicht nach,
//   GET /runs?status=active lässt sie weg (createActiveRunsQueryOptions), und ein zweiter Abschluss desselben
//   Tasks wird abgelehnt (useTaskActions). Sonst stünde der Task wieder in Today, bevor der Server den
//   Abschluss hat, und ließe sich doppelt abschließen.
// - pendingCompletions: completionRefs von Abschlüssen, deren Mutation noch kommt (z. B. wartet der Abschluss
//   auf die Run-ID eines Starts). Der Erfolgsscreen zeigt dann den Platzhalter; ist ein completionRef weder
//   hier noch im Mutation-Cache (Neuladen im Web, App-Neustart, Deep-Link), gibt es nichts mehr zu warten.
const states = new WeakMap();

export const getRunSync = (queryClient) => {
  let state = states.get(queryClient);
  if (!state) {
    state = { pendingStarts: new Map(), completing: new Set(), pendingCompletions: new Set() };
    states.set(queryClient, state);
  }
  return state;
};

// Logout: offene Starts und Abschlüsse des alten Kontos nicht in die nächste Session übernehmen
export const resetRunSync = (queryClient) => {
  states.delete(queryClient);
};
