/* global jest */
import "react-native-gesture-handler/jestSetup";
import "react-native-reanimated/mock";

jest.mock("@react-native-async-storage/async-storage");
jest.mock("react-native-safe-area-context");
jest.mock("react-i18next");
jest.mock("expo-router");
// better-auth-Client: manueller Mock in src/api/client/__mocks__/authClient.js
jest.mock("@/api/client/authClient");

const originalWarn = console.warn;
console.warn = (...args) => {
  if (typeof args[0] === "string" && args[0].includes("SafeAreaView has been deprecated")) {
    return;
  }
  originalWarn(...args);
};
