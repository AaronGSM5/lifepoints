import { useEffect } from "react";

import { useRouter } from "expo-router";

// "/" zeigt nie selbst einen Screen: weiter nach Home. Ausgeloggte leiten die Guards im Root-Layout
// zum Login bzw. ins Onboarding um, bevor ein geschützter Screen rendert.
// Kein <Redirect>: der leitet erst bei einem Fokus-Ereignis um. Ab expo-router 58 bleibt das aus, wenn ein Guard
// (gesperrte URL oder Login/Onboarding fertig) auf diesen ersten Screen springt, und "/" bliebe leer.
export default function Index() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/home");
  }, [router]);

  return null;
}
