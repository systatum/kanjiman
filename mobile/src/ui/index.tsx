import React, { useEffect, useState } from "react"
import { StatusBar, View } from "react-native"
import { DefaultTheme, NavigationContainer } from "@react-navigation/native"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { StyleSheet } from "react-native-unistyles"
import { openDatabases } from "@db/index"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import Router from "./router"

const Startup = {
  LOADING: "loading",
  READY: "ready",
  FAILED: "failed",
} as const

type Startup = (typeof Startup)[keyof typeof Startup]

function App(): React.JSX.Element | null {
  const { formatMessage } = useIntl()
  const [startup, setStartup] = useState<Startup>(Startup.LOADING)

  useEffect(() => {
    openDatabases().then(
      () => setStartup(Startup.READY),
      () => setStartup(Startup.FAILED),
    )
  }, [])

  if (startup === Startup.LOADING) {
    return null
  }

  if (startup === Startup.FAILED) {
    return (
      <View style={styles.failure}>
        <AppText style={styles.failureText}>
          {formatMessage({ id: messages.err.startup })}
        </AppText>
      </View>
    )
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer theme={DefaultTheme}>
        <Router />
      </NavigationContainer>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create((theme) => ({
  failure: {
    flex: 1,
    justifyContent: "center",
    padding: theme.spacing.screen,
    backgroundColor: theme.colors.background,
  },
  failureText: {
    ...theme.typeface("medium", 17, "body"),
    color: theme.colors.text,
    textAlign: "center",
  },
}))

export default App
