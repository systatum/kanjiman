const { hashInlinedFiles } = require("./scripts/inlined-files")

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
          "@services": "./src/services",
          "@constants": "./src/constants",
          "@test": "./test",
        },
      },
    ],
    // Bundles migrations, translations and icons as inline strings. The plugin ignores
    // the version, which only makes Jest notice that one of these files changed.
    [
      "inline-import",
      { extensions: [".sql", ".ftl", ".svg"], version: hashInlinedFiles() },
    ],
    ["react-native-unistyles/plugin", { root: "src" }],
    // Lets animations run on the UI thread. Must be the last plugin in the list.
    "react-native-worklets/plugin",
  ],
}
