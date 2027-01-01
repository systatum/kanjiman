import { StyleSheet } from "react-native-unistyles"
import { lightTheme } from "./ui/theme"

const appThemes = {
  light: lightTheme,
}

const breakpoints = {
  xs: 0,
}

type AppThemes = typeof appThemes
type AppBreakpoints = typeof breakpoints

declare module "react-native-unistyles" {
  export interface UnistylesThemes extends AppThemes {}
  export interface UnistylesBreakpoints extends AppBreakpoints {}
}

StyleSheet.configure({
  themes: appThemes,
  breakpoints,
  settings: {
    initialTheme: "light",
  },
})
