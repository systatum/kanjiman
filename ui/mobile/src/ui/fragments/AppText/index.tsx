import React from "react"
import { Text, type TextProps } from "react-native"
import { MAX_FONT_SCALE } from "@constants/fonts"

function AppText(props: TextProps): React.JSX.Element {
  return <Text maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />
}

export default AppText
