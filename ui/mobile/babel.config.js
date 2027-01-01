const { hashInlinedFiles } = require("./scripts/inlined-files")

module.exports = {
  presets: ["module:@react-native/babel-preset"],
  plugins: [
    [
      "module-resolver",
      {
        root: ["."],
        alias: {
          "@ui": "./ui",
          "@i18n": "./services/i18n",
          "@db": "./services/db",
          "@services": "./services",
          "@constants": "./constants",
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
    ["react-native-unistyles/plugin", { root: "ui" }],
  ],
}
