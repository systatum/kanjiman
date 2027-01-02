import React, { useMemo } from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { MAX_FONT_SCALE } from "@constants/fonts"
import type { SentencePiece } from "@constants/records/ExampleRecord"
import { splitIntoUnits, type SentencePart } from "@services/furigana"
import JapaneseText from "@ui/fragments/JapaneseText"

// Lets two kana stand above one kanji, as in books.
const FURIGANA_SCALE = 0.5
// Shows which reading belongs to which kanji when they fill their whole width.
const FURIGANA_GAP = 0.14
const LINE_GAP = 0.2
// Fits on every phone. Longer text, such as a long Latin word, may need more lines.
const SHORT_TEXT_LENGTH = 10

interface Props {
  pieces: SentencePiece[]
  /** Lists the ways to write the studied word, the usual one first. */
  forms: string[]
  size: number
}

/** Shows text with its reading centered above it. The wider one decides the width. */
function Part(props: { part: SentencePart; size: number }): React.JSX.Element {
  const { part, size } = props
  const { text, kana, isStudied } = part
  const canShrink = kana || text.length > SHORT_TEXT_LENGTH
  const color = isStudied && styles.studied
  return (
    <View style={[styles.part, canShrink && styles.shrinkable]}>
      {kana ? (
        <JapaneseText
          style={[styles.furigana(size), color]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {kana}
        </JapaneseText>
      ) : null}
      <JapaneseText style={[styles.text(size), color]}>{text}</JapaneseText>
    </View>
  )
}

/** Shows a sentence with the reading of its kanji, and marks the studied word. */
function FuriganaText(props: Props): React.JSX.Element {
  const { pieces, forms, size } = props
  const units = useMemo(() => splitIntoUnits(pieces, forms), [pieces, forms])
  const hasFurigana = pieces.some(([, kana]) => kana)
  const sentence = pieces.map(([text]) => text).join("")
  return (
    <View
      accessible
      accessibilityLabel={sentence}
      style={styles.sentence(size)}
    >
      {units.map((unit, index) => (
        <View key={index} style={styles.unit(size, hasFurigana)}>
          {unit.map((part, partIndex) => (
            <Part key={partIndex} part={part} size={size} />
          ))}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create((theme, rt) => {
  const getText = (size: number) => theme.typeface("study", size, "furigana")
  const getFurigana = (size: number) => getText(size * FURIGANA_SCALE)
  const fontScale = Math.min(rt.fontScale, MAX_FONT_SCALE)
  return {
    sentence: (size: number) => ({
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: size * LINE_GAP,
    }),
    // Keeps the space for readings on every line, so that all lines are equally high.
    unit: (size: number, hasFurigana: boolean) => {
      const height = getText(size).lineHeight + getFurigana(size).lineHeight
      return {
        flexDirection: "row",
        alignItems: "flex-end",
        maxWidth: "100%",
        minHeight: hasFurigana ? height * fontScale : 0,
      }
    },
    part: {
      alignItems: "center",
    },
    // Keeps a very long reading on the screen, without squeezing the brackets beside it.
    shrinkable: {
      flexShrink: 1,
    },
    text: getText,
    furigana: (size: number) => ({
      ...getFurigana(size),
      marginHorizontal: (size * FURIGANA_GAP) / 2,
    }),
    studied: {
      color: theme.colors.primary,
    },
  }
})

export default FuriganaText
