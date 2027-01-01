import React from "react"
import { NavigationContainer } from "@react-navigation/native"
import { act, render, type RenderAPI } from "@testing-library/react-native"
import Navigator, { type RootStackParamList } from "@ui/navigator"

/** Lets the pending database answers arrive and render. */
export async function flush(): Promise<void> {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)))
}

/** Opens the app's own navigator on the given stack of screens. */
export async function renderScreens(
  ...routes: {
    [Name in keyof RootStackParamList]: {
      name: Name
      params?: RootStackParamList[Name]
    }
  }[keyof RootStackParamList][]
): Promise<RenderAPI> {
  const screen = render(
    <NavigationContainer
      initialState={{
        index: routes.length - 1,
        routes,
      }}
    >
      <Navigator />
    </NavigationContainer>,
  )
  await flush()
  return screen
}
