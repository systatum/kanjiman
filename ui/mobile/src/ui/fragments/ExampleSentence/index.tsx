import React from "react"
import { StyleSheet } from "react-native-unistyles"
import type { Example } from "@constants/records/ExampleRecord"
import AppText from "@ui/fragments/AppText"
import FuriganaText from "@ui/fragments/FuriganaText"

interface Props {
  example: Example
  /** Lists the ways to write the studied word, the usual one first. */
  forms: string[]
  size: number
}

function ExampleSentence(props: Props): React.JSX.Element {
  const { example, forms, size } = props
  return (
    <>
      <FuriganaText pieces={example.furigana} forms={forms} size={size} />
      <AppText style={styles.translation}>{example.translation}</AppText>
    </>
  )
}

const styles = StyleSheet.create((theme) => ({
  translation: {
    ...theme.typeface("medium", 15, "body"),
    marginTop: 4,
    color: theme.colors.textSecondary,
  },
}))

export default ExampleSentence
