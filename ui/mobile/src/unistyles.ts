import { StyleSheet } from "react-native-unistyles"

const fonts = {
  // Shows the Japanese that the learner studies as a written shape.
  study: "KleeOne-SemiBold",
  // Show everything else. The name picks the weight, as Android fakes a bold otherwise.
  medium: "ZenKakuGothicNew-Medium",
  bold: "ZenKakuGothicNew-Bold",
  black: "ZenKakuGothicNew-Black",
} as const

const LINE_HEIGHTS = {
  title: 1.2,
  body: 1.45,
  sentence: 1.5,
  // Keeps a reading close to its kanji.
  furigana: 1.3,
} as const

type Font = keyof typeof fonts
type LineHeight = keyof typeof LINE_HEIGHTS

/** Combines a font with its size and the line height that suits the kind of text. */
function typeface(font: Font, fontSize: number, lineHeight: LineHeight) {
  return {
    fontFamily: fonts[font],
    fontSize,
    lineHeight: Math.round(fontSize * LINE_HEIGHTS[lineHeight]),
  }
}

const lightTheme = {
  colors: {
    background: "#ffffff",
    primary: "#db1f26",
    primaryDark: "#8f0f17",
    primaryPale: "#fbe9e9",
    onPrimary: "#ffffff",
    divider: "#efdcdc",
    dividerPink: "#f6c9c9",
    disabled: "#c9a9a9",
    tileBorder: "#cdb9b9",
    text: "#1f1315",
    textSecondary: "#6b5558",
  },
  // Show how well the learner knows something, from the first practice to mastery.
  mastery: {
    started: "#fad3d4",
    learning: "#f0979b",
    familiar: "#d91e36",
    mastered: "#760a18",
  },
  spacing: {
    screen: 20,
  },
  typeface,
}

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
