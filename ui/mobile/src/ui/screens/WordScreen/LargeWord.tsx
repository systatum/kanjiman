import React from "react"
import type { StyleProp, TextStyle } from "react-native"
import type { WordDetails } from "@constants/records/WordRecord"
import JapaneseText from "@ui/fragments/JapaneseText"

interface Props {
  word: WordDetails
  style: StyleProp<TextStyle>
  onOpenKanji: (kanjiId: number) => void
}

/** Shows a word whose kanji can be tapped, unless they have no entry. */
function LargeWord(props: Props): React.JSX.Element {
  const { word, style, onOpenKanji } = props
  const kanjiIds = new Map(word.kanji.map(({ id, literal }) => [literal, id]))
  return (
    <JapaneseText
      style={style}
      accessibilityRole="header"
      accessibilityLabel={word.text}
      isFixedSize
    >
      {[...word.text].map((character, index) => {
        const kanjiId = kanjiIds.get(character)
        return (
          <JapaneseText
            key={index}
            style={style}
            isFixedSize
            onPress={
              kanjiId === undefined ? undefined : () => onOpenKanji(kanjiId)
            }
          >
            {character}
          </JapaneseText>
        )
      })}
    </JapaneseText>
  )
}

export default LargeWord
