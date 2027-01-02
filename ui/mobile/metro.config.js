const { getDefaultConfig, mergeConfig } = require("@react-native/metro-config")

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const defaultConfig = getDefaultConfig(__dirname)
const config = {
  resolver: {
    // Lets the app import .sql and .ftl files, which Babel then inlines.
    sourceExts: [...defaultConfig.resolver.sourceExts, "sql", "ftl"],
  },
}

module.exports = mergeConfig(defaultConfig, config)
