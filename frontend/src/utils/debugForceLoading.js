// TEMPORÄR: hält die App dauerhaft im Ladezustand, um alle Skeletons am Gerät zu beurteilen.
// Nur in der Entwicklung, nie in Tests. Vor dem Merge diesen Commit zurücknehmen.
export const DEBUG_FORCE_LOADING = __DEV__ && process.env.NODE_ENV !== "test";
