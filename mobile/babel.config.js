module.exports = {
  presets: ["module:@react-native/babel-preset"],
  plugins: [
    [
      "module-resolver",
      {
        root: ["."],
        alias: {
          "@ui": "./src/ui",
          "@i18n": "./src/i18n",
          "@db": "./src/db",
          "@constants": "./src/constants",
          "@test": "./test",
        },
      },
    ],
    // Bundles migrations, translations and icons as inline strings.
    ["inline-import", { extensions: [".sql", ".ftl", ".svg"] }],
    ["react-native-unistyles/plugin", { root: "src" }],
  ],
}
