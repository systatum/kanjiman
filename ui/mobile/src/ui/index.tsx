import React, { useEffect, useState } from "react"
import { StatusBar } from "react-native"
import { DefaultTheme, NavigationContainer } from "@react-navigation/native"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { prepareDictionary, runMigrations } from "@db/repo"
import LoadingScreen from "@ui/screens/LoadingScreen"
import StartupFailure from "@ui/fragments/StartupFailure"
import Router from "@ui/router"
import { announceDictionaryUpdate } from "./dictionaryUpdates"

const Startup = {
  LOADING: "loading",
  READY: "ready",
  FAILED: "failed",
} as const

type Startup = (typeof Startup)[keyof typeof Startup]

function App(): React.JSX.Element {
  const [startup, setStartup] = useState<Startup>(Startup.LOADING)

  const [progress, setProgress] = useState<number>()

  useEffect(() => {
    async function bootstrap() {
      await runMigrations()
      await prepareDictionary(setProgress, announceDictionaryUpdate)
    }
    bootstrap().then(
      () => setStartup(Startup.READY),
      () => setStartup(Startup.FAILED),
    )
  }, [])

  if (startup === Startup.LOADING) {
    // Stays blank on later launches, which have nothing to prepare.
    return (
      <SafeAreaProvider>
        {progress === undefined ? null : <LoadingScreen progress={progress} />}
      </SafeAreaProvider>
    )
  }

  if (startup === Startup.FAILED) {
    return <StartupFailure />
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

export default App
