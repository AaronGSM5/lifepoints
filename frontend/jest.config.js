module.exports = {
  preset: "jest-expo",
  maxWorkers: 3,
  globalSetup: "./jest.globalSetup.js",
  setupFilesAfterEnv: ["./jest.setup.js"],
  // better-auth liefert ESM als .mjs: für den Test des echten Auth-Clients (authClient.test.js) mit Babel übersetzen
  transform: { "^.+\\.mjs$": "babel-jest" },
  transformIgnorePatterns: [
    "node_modules/(?!(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|@react-native-async-storage|better-auth|@better-auth/.*|@better-fetch/.*|nanostores|better-call|jose|defu|rou3|uncrypto|@noble/.*)/"
  ],
  coveragePathIgnorePatterns: ["/node_modules/", "/public/assets/", "/src/constants/", "/src/mocks/"]
};
