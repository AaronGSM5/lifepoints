// Jest-Resolver: verkettet den Resolver von Reanimated (ab 4.7 nötig, lädt in Jest die Web-Varianten
// einiger Reanimated-/Worklets-Dateien statt der nativen) mit dem Resolver des React-Native-Presets,
// den jest-expo sonst allein setzt und der durch einen eigenen `resolver` ersetzt würde.
const reanimatedResolver = require("react-native-reanimated/jest/resolver");
const reactNativeResolver = require(require("jest-expo/jest-preset").resolver);

module.exports = (request, options) =>
  reanimatedResolver(request, {
    ...options,
    defaultResolver: (req, opts) => reactNativeResolver(req, { ...opts, defaultResolver: options.defaultResolver })
  });
