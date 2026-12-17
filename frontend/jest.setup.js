/* global jest */
import "react-native-gesture-handler/jestSetup";
import "react-native-reanimated/mock";

// Ab Reanimated 4.2 lädt der Reanimated-Mock react-native-worklets, dessen nativer Teil in Jest fehlt
jest.mock("react-native-worklets", () => require("react-native-worklets/lib/module/mock"));

jest.mock("@react-native-async-storage/async-storage");
jest.mock("react-native-safe-area-context");
jest.mock("react-i18next");
jest.mock("expo-router");
// Icon-Paket mit über 3000 Dateien: Attrappe in __mocks__/react-native-remix-icon.js
jest.mock("react-native-remix-icon");
// better-auth-Client: manueller Mock in src/api/client/__mocks__/authClient.js
jest.mock("@/api/client/authClient");

const originalWarn = console.warn;
console.warn = (...args) => {
  if (typeof args[0] === "string" && args[0].includes("SafeAreaView has been deprecated")) {
    return;
  }
  originalWarn(...args);
};
