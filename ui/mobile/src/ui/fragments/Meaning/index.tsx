import React from "react"
import { Pressable, View } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import type { WordMeaning } from "@constants/records/WordRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import ExampleSentence from "@ui/fragments/ExampleSentence"
import Icon from "@ui/fragments/Icon"

const ARROW_SIZE = 20
const ARROW_STROKE_WIDTH = 2

interface Props {
  meaning: WordMeaning
  /** Lists the ways to write the word, so that the example can mark it. */
  forms: string[]
  onPress: () => void
}

/** Shows one meaning with its first example. Without an example it cannot be tapped. */
function Meaning(props: Props): React.JSX.Element {
  const { meaning, forms, onPress } = props
  const { formatMessage } = useIntl()
  const { theme } = useUnistyles()

  const gloss = meaning.glosses.join(", ")
  const text = (
    <>
      <AppText style={styles.gloss}>{gloss}</AppText>
      {meaning.note ? (
        <AppText style={styles.note}>{meaning.note}</AppText>
      ) : null}
    </>
  )
  if (!meaning.example) {
    return (
      <View style={styles.meaning}>
        <View style={styles.content}>{text}</View>
      </View>
    )
  }

  return (
    <Pressable
      style={styles.meaning}
      accessibilityRole="button"
      accessibilityLabel={formatMessage(
        { id: messages.word.openExamples },
        { gloss },
      )}
      onPress={onPress}
    >
      <View style={styles.content}>
        {text}
        <ExampleSentence example={meaning.example} forms={forms} size={18} />
      </View>
      <Icon
        name="next"
        size={ARROW_SIZE}
        strokeWidth={ARROW_STROKE_WIDTH}
        color={theme.colors.textSecondary}
      />
    </Pressable>
  )
}

const styles = StyleSheet.create((theme) => ({
  meaning: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingVertical: 15,
    paddingLeft: 16,
    paddingRight: 12,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.dividerPink,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
  },
  gloss: {
    ...theme.typeface("bold", 16, "body"),
    flexShrink: 1,
    color: theme.colors.text,
  },
  note: {
    ...theme.typeface("medium", 14, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default Meaning
