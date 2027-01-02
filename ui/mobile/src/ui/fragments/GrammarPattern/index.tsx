import React from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"

interface Props {
  pattern: string
  /** Tells how to read a pattern with kanji. */
  kana?: string
}

/** Shows a pattern on its own line, with its reading centered beside it. */
function GrammarPattern(props: Props): React.JSX.Element {
  const { pattern, kana } = props
  return (
    <View style={styles.line}>
      <JapaneseText
        style={styles.pattern}
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {pattern}
      </JapaneseText>
      {kana ? <AppText style={styles.kana}>{kana}</AppText> : null}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  // Moves the reading below a pattern that leaves no room beside it.
  line: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: 14,
  },
  pattern: {
    ...theme.typeface("study", 42, "title"),
    maxWidth: "100%",
    color: theme.colors.primary,
  },
  kana: {
    ...theme.typeface("medium", 20, "body"),
    color: theme.colors.text,
  },
}))

export default GrammarPattern
