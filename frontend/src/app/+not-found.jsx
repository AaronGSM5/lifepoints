import { Redirect } from "expo-router";

// Unbekannte URL (Tippfehler, alter Link, Deep Link ohne Route): wie "/" behandeln statt Expo Routers
// technischer Seite "Unmatched Route". Steht im Guard der Eingeloggten: Ausgeloggte leiten die Guards im
// Root-Layout zum Login bzw. ins Onboarding um, bevor diese Route rendert.
export default function NotFound() {
  return <Redirect href="/home" />;
}
