import React, { useEffect, useState } from "react"
import { StatusBar } from "react-native"
import { DefaultTheme, NavigationContainer } from "@react-navigation/native"
import { SafeAreaProvider } from "react-native-safe-area-context"
import { RegistryKey } from "@constants/registry"
import {
  onDictionaryDamage,
  openLearnerData,
  prepareDictionary,
  repairDictionary,
  repo,
} from "@db/repo"
import WelcomeScreen from "@ui/screens/WelcomeScreen"
import StartupFailure from "@ui/fragments/StartupFailure"
import Router from "@ui/router"
import { announceDictionaryUpdate } from "./dictionaryUpdates"

const Startup = {
  LOADING: 0,
  READY: 1,
  FAILED: 2,
} as const

type Startup = (typeof Startup)[keyof typeof Startup]

function App(): React.JSX.Element {
  const [startup, setStartup] = useState<Startup>(Startup.LOADING)
  const [hasStarted, setHasStarted] = useState<boolean>()
  const [progress, setProgress] = useState<number>()

  useEffect(() => {
    const events = {
      onProgress: setProgress,
      onComplete: announceDictionaryUpdate,
    }
    const follow = (preparation: Promise<void>) =>
      preparation.then(
        () => setStartup(Startup.READY),
        () => setStartup(Startup.FAILED),
      )
    async function prepare() {
      await openLearnerData()
      setHasStarted(await repo.registry.get(RegistryKey.HAS_STARTED))
      await prepareDictionary(events)
    }
    follow(prepare())
    return onDictionaryDamage(() => {
      setStartup(Startup.LOADING)
      follow(repairDictionary(events))
    })
  }, [])

  const start = () => {
    setHasStarted(true)
    repo.registry.set(RegistryKey.HAS_STARTED, true)
  }

  const renderContent = () => {
    if (startup === Startup.FAILED) {
      return <StartupFailure />
    }
    if (hasStarted === false) {
      return (
        <WelcomeScreen
          progress={progress ?? 0}
          isReady={startup === Startup.READY}
          onStart={start}
        />
      )
    }
    if (startup === Startup.READY) {
      return (
        <NavigationContainer theme={DefaultTheme}>
          <Router />
        </NavigationContainer>
      )
    }
    // Stays blank on later launches, unless the dictionary has to be filled again.
    return progress === undefined ? null : (
      <WelcomeScreen progress={progress} isReady={false} />
    )
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {renderContent()}
    </SafeAreaProvider>
  )
}

export default App
