import React from "react"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import type { Level } from "@constants/levels"
import ChooseLevelScreen from "@ui/screens/ChooseLevelScreen"
import ExamplesScreen from "@ui/screens/ExamplesScreen"
import ExploreScreen from "@ui/screens/ExploreScreen"
import GrammarScreen from "@ui/screens/GrammarScreen"
import LevelDetailsScreen from "@ui/screens/LevelDetailsScreen"
import WordScreen from "@ui/screens/WordScreen"

export type RootStackParamList = {
  ChooseLevel: undefined
  LevelDetails: { level: Level; title: string }
  // Without a level, the entry does not belong to a list and shows no arrows.
  Explore: { kanjiId: number; level?: Level }
  Word: { wordId: number; level?: Level }
  Grammar: { grammarId: number; level?: Level }
  Examples: { meaningId: number }
}

const Stack = createNativeStackNavigator<RootStackParamList>()

function Router(): React.JSX.Element {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ChooseLevel" component={ChooseLevelScreen} />
      <Stack.Screen name="LevelDetails" component={LevelDetailsScreen} />
      <Stack.Screen name="Explore" component={ExploreScreen} />
      <Stack.Screen name="Word" component={WordScreen} />
      <Stack.Screen name="Grammar" component={GrammarScreen} />
      <Stack.Screen name="Examples" component={ExamplesScreen} />
    </Stack.Navigator>
  )
}

export default Router
