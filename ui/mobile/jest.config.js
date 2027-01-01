module.exports = {
  preset: "@react-native/jest-preset",
  // Gives the animation libraries their versions for tests, without native code.
  resolver: "react-native-reanimated/jest/resolver.js",
  // Detox runs test/e2e with its own config.
  testPathIgnorePatterns: ["<rootDir>/node_modules/", "<rootDir>/test/e2e/"],
  // Lists the preset's own entry too, since this replaces the preset's list.
  setupFiles: [
    require.resolve("@react-native/jest-preset/jest/setup.js"),
    "react-native-unistyles/mocks",
    "<rootDir>/src/unistyles.ts",
    "<rootDir>/test/unit/tools/hermes.js",
  ],
  // Transforms the packages that ship ES modules.
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-unistyles|react-native-reanimated|react-native-worklets)/)",
  ],
}
