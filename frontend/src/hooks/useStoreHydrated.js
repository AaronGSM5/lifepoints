import { useEffect, useState } from "react";

import useStore from "@/store/useStore";

// true, sobald der persistierte Store aus AsyncStorage geladen ist.
// Vorher stehen Login- und Onboarding-Status noch auf ihren Standardwerten (false).
export function useStoreHydrated() {
  const [hydrated, setHydrated] = useState(() => useStore.persist.hasHydrated());

  useEffect(() => {
    const unsubscribe = useStore.persist.onFinishHydration(() => setHydrated(true));
    // Hydration kann zwischen erstem Render und Effekt fertig geworden sein
    if (useStore.persist.hasHydrated()) setHydrated(true);
    return unsubscribe;
  }, []);

  return hydrated;
}
