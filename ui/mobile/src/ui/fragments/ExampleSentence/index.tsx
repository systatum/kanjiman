import React from "react"
import { StyleSheet } from "react-native-unistyles"
import type { Example } from "@constants/records/ExampleRecord"
import { splitSentence } from "@services/sentence"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"

interface Props {
  example: Example
  /** Lists the ways to write the studied word, the usual one first. */
  forms: string[]
  size: number
}

function ExampleSentence(props: Props): React.JSX.Element {
  const { example, forms, size } = props
  const { before, word, after } = splitSentence(example.text, forms)
  return (
    <>
      <JapaneseText style={styles.sentence(size)}>
        {before}
        {word ? (
          <JapaneseText style={styles.word(size)}>{word}</JapaneseText>
        ) : null}
        {after}
      </JapaneseText>
      <AppText style={styles.translation}>{example.translation}</AppText>
    </>
  )
}

const styles = StyleSheet.create((theme) => ({
  sentence: (size: number) => theme.typeface("study", size, "sentence"),
  word: (size: number) => ({
    ...theme.typeface("study", size, "sentence"),
    color: theme.colors.primary,
  }),
  translation: {
    ...theme.typeface("medium", 15, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default ExampleSentence
