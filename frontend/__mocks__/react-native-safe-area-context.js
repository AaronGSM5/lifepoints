const React = require("react");

module.exports = {
  SafeAreaProvider: ({ children }) => children,
  SafeAreaView: ({ children }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
  // Ab expo-router 58 liest SafeAreaProviderCompat (Tabs) diese Kontexte per use(); ohne sie bricht das Rendern ab
  SafeAreaInsetsContext: React.createContext(null),
  SafeAreaFrameContext: React.createContext(null),
  initialWindowMetrics: null
};
