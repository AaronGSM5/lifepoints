// Abgleich zwischen Tracken und Abschließen desselben Tasks, je QueryClient (Tests bauen eigene Clients).
// - pendingStarts: Task-ID → Promise der Run-ID eines laufenden POST /runs (null, wenn der Start fehlschlug).
//   Ein Abschluss wartet darauf, statt parallel einen zweiten POST /runs zu schicken.
// - completing: Task-IDs, deren Abschluss unterwegs ist. Die Antwort auf den Start lädt dann nicht nach,
//   sonst stünde der Task kurz wieder in Today, bevor der Server den Abschluss hat.
const states = new WeakMap();

export const getRunSync = (queryClient) => {
  let state = states.get(queryClient);
  if (!state) {
    state = { pendingStarts: new Map(), completing: new Set() };
    states.set(queryClient, state);
  }
  return state;
};

// Logout: offene Starts und Abschlüsse des alten Kontos nicht in die nächste Session übernehmen
export const resetRunSync = (queryClient) => {
  states.delete(queryClient);
};
