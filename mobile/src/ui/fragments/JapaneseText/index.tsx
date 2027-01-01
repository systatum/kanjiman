import React from "react"
import { Text, type TextProps } from "react-native"
import { StyleSheet } from "react-native-unistyles"

interface Props extends TextProps {
  /** Keeps large kanji and tiles at their size when the phone enlarges text. */
  isFixedSize?: boolean
}

/** Shows Japanese to study in Klee One, which has far more kanji than the other font. */
function JapaneseText(props: Props): React.JSX.Element {
  const { isFixedSize = false, style, ...rest } = props
  return (
    <Text
      accessibilityLanguage="ja"
      allowFontScaling={!isFixedSize}
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[styles.text, style]}
    />
  )
}

const styles = StyleSheet.create((theme) => ({
  text: {
    ...theme.typeface("study", 18, "sentence"),
    color: theme.colors.text,
  },
}))

export default JapaneseText
