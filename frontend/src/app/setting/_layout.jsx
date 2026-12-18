import { Stack } from "expo-router";

export default function SettingsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ title: "Settings" }} />
      <Stack.Screen name="edit-profile" options={{ title: "Edit Profile" }} />
      <Stack.Screen name="security" options={{ title: "Security & Login" }} />

      <Stack.Screen name="language" options={{ title: "Language & Region" }} />

      <Stack.Screen name="support" options={{ title: "Help & Support" }} />
      <Stack.Screen name="privacy" options={{ title: "Privacy Policy" }} />
      <Stack.Screen name="terms" options={{ title: "Terms of Service" }} />
      {/* Ab expo-router 58 rendert ein Navigator nur deklarierte Screens: jeder Screen unter setting/ muss hier stehen */}
      <Stack.Screen name="legal-detail" />
    </Stack>
  );
}
