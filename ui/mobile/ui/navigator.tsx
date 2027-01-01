import React from "react"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import type { Level } from "@constants/levels"
import ChooseLevelScreen from "@ui/screens/ChooseLevelScreen"
import LevelDetailsScreen from "@ui/screens/LevelDetailsScreen"

export type RootStackParamList = {
  ChooseLevel: undefined
  LevelDetails: { level: Level; title: string }
}

const Stack = createNativeStackNavigator<RootStackParamList>()

function Navigator(): React.JSX.Element {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ChooseLevel" component={ChooseLevelScreen} />
      <Stack.Screen name="LevelDetails" component={LevelDetailsScreen} />
    </Stack.Navigator>
  )
}

export default Navigator
