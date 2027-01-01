import React, { type PropsWithChildren } from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import type { KanjiDetails } from "@constants/records/KanjiRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"

const BOX_SIZE = 124
const FONT_SIZE = 94
// Klee One draws kanji low in their line, which shows in a box of this size.
const RAISE = 0.08 * FONT_SIZE

/** Names the levels of a kanji, such as JLPT N5, school year 1. */
function useLevelText(kanji: KanjiDetails): string {
  const { formatMessage } = useIntl()
  const { jlpt, school } = kanji.level
  const levels: string[] = []
  if (jlpt) {
    levels.push(formatMessage({ id: messages.explore.jlpt }, { level: jlpt }))
  }
  if (school) {
    const year = school.toLowerCase()
    levels.push(formatMessage({ id: messages.explore.school }, { year }))
  }
  const text = levels.join(", ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Shows the kanji in large type, with its meanings, its levels and the children. */
function KanjiSummary(
  props: PropsWithChildren<{ kanji: KanjiDetails }>,
): React.JSX.Element {
  const { kanji, children } = props
  const levelText = useLevelText(kanji)
  return (
    <View style={styles.summary}>
      <View style={styles.box}>
        <JapaneseText style={styles.literal} isFixedSize>
          {kanji.literal}
        </JapaneseText>
      </View>
      <View style={styles.details}>
        <AppText
          style={styles.meanings}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {kanji.meanings.join(", ")}
        </AppText>
        {levelText ? <AppText style={styles.level}>{levelText}</AppText> : null}
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  summary: {
    flexDirection: "row",
    gap: 18,
  },
  box: {
    width: BOX_SIZE,
    height: BOX_SIZE,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderRadius: 24,
    borderColor: theme.colors.primary,
  },
  literal: {
    ...theme.typeface("study", FONT_SIZE, "title"),
    transform: [{ translateY: -RAISE }],
    color: theme.colors.primary,
  },
  details: {
    flex: 1,
    minHeight: BOX_SIZE,
    gap: 1,
  },
  meanings: {
    ...theme.typeface("black", 23, "title"),
    marginTop: 6,
    color: theme.colors.text,
  },
  level: {
    ...theme.typeface("medium", 15, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default KanjiSummary
