import { Redirect } from "expo-router";

// "/" zeigt nie selbst einen Screen: weiter nach Home. Ausgeloggte leiten die Guards im Root-Layout
// zum Login bzw. ins Onboarding um, bevor ein geschützter Screen rendert.
export default function Index() {
  return <Redirect href="/home" />;
}
