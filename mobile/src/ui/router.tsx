import React from "react"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import ChooseLevelScreen from "@ui/screens/ChooseLevelScreen"

export type RootStackParamList = {
  ChooseLevel: undefined
}

const Stack = createNativeStackNavigator<RootStackParamList>()

function Router(): React.JSX.Element {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ChooseLevel" component={ChooseLevelScreen} />
    </Stack.Navigator>
  )
}

export default Router
