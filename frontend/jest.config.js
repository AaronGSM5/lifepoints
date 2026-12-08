module.exports = {
  preset: 'jest-expo',
  resolver: './jest.resolver.js',
  maxWorkers: 3,
  globalSetup: './jest.globalSetup.js',
  setupFilesAfterEnv: ['./jest.setup.js'],
  transformIgnorePatterns: [
    "node_modules/(?!(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|@react-native-async-storage)/"
  ],
  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/public/assets/",
    "/src/constants/",
    "/src/mocks/"
  ]
};