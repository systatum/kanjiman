import React, { useEffect, useState } from "react"
import { StatusBar } from "react-native"
import { DefaultTheme, NavigationContainer } from "@react-navigation/native"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { openDatabases } from "@db/index"
import StartupFailure from "@ui/fragments/StartupFailure"
import Navigator from "@ui/navigator"

const Startup = {
  LOADING: "loading",
  READY: "ready",
  FAILED: "failed",
} as const

type Startup = (typeof Startup)[keyof typeof Startup]

function App(): React.JSX.Element | null {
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
    return <StartupFailure />
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer theme={DefaultTheme}>
        <Navigator />
      </NavigationContainer>
    </SafeAreaProvider>
  )
}

export default App
