// Reanimated 4.7 / Worklets brauchen in Jest ihren eigenen Resolver (lädt die JS- statt der nativen Module).
// Er wird vor den Resolver aus dem jest-expo-Preset geschaltet, damit dessen Regeln für react-native erhalten bleiben.
const presetResolver = require(require('jest-expo/jest-preset').resolver);
const reanimatedResolver = require('react-native-reanimated/jest/resolver');

module.exports = (request, options) =>
  reanimatedResolver(request, {
    ...options,
    defaultResolver: (req, opts) => presetResolver(req, { ...opts, defaultResolver: options.defaultResolver }),
  });
