// Leichter Ersatz für react-native-remix-icon: Das echte Paket importiert über 3000 Icon-Dateien.
// Ohne Jest-Cache übersetzt Jest sie beim ersten Rendern eines Icons und sprengt dann das Test-Timeout.
const React = require("react");
const { View } = require("react-native");

const RemixIcon = ({ name, size = 24 }) =>
  React.createElement(View, { testID: `remix-icon-${name}`, style: { width: size, height: size } });

module.exports = { __esModule: true, default: RemixIcon };
