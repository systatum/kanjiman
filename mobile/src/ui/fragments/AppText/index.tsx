import React from "react"
import { Text, type TextProps } from "react-native"

/** Caps how far the text size of the phone can enlarge normal text. */
const MAX_FONT_SCALE = 1.3

function AppText(props: TextProps): React.JSX.Element {
  return <Text maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />
}

export default AppText
