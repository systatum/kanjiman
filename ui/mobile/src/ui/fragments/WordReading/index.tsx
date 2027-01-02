import React from "react"
import { Pressable, View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import type { ListedReading } from "@constants/records/WordRecord"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"
import Meaning from "@ui/fragments/Meaning"
import UsuallyKana from "@ui/fragments/UsuallyKana"

interface Props {
  reading: ListedReading
  onOpenWord: () => void
  onOpenExamples: (meaningId: number) => void
}

/** Shows a word with one of its readings, followed by the meanings of that reading. */
function WordReading(props: Props): React.JSX.Element {
  const { reading, onOpenWord, onOpenExamples } = props
  const { word, kana, spellings, level, isUsuallyKana, meanings } = reading
  const kanaText = kana.join(", ")
  const label = [word, kanaText, level.jlpt].filter(Boolean).join(", ")
  return (
    <View>
      <Pressable
        style={styles.header}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onOpenWord}
      >
        <JapaneseText style={styles.word}>{word}</JapaneseText>
        <AppText style={styles.kana}>{kanaText}</AppText>
        <AppText style={styles.level}>{level.jlpt}</AppText>
      </Pressable>
      {isUsuallyKana ? <UsuallyKana /> : null}
      {meanings.map((meaning) => (
        <Meaning
          key={meaning.id}
          meaning={meaning}
          forms={[word, ...spellings, ...kana]}
          onPress={() => onOpenExamples(meaning.id)}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: "row",
    alignItems: "baseline",
    paddingTop: 9,
    paddingBottom: 9,
    paddingHorizontal: 16,
    gap: 10,
    backgroundColor: theme.colors.primaryPale,
  },
  word: {
    ...theme.typeface("study", 27, "title"),
    flexShrink: 1,
  },
  kana: {
    ...theme.typeface("bold", 16, "body"),
    flex: 1,
    color: theme.colors.text,
  },
  level: {
    ...theme.typeface("medium", 14, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default WordReading
