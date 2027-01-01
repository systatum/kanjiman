import React, { useState } from "react"
import { Pressable, View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { repo } from "@db/repo"
import type { SoundFamily } from "@constants/records/KanjiRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"
import { useQuery } from "@ui/useQuery"
import Panel from "./Panel"
import ShowMore from "./ShowMore"

const FIRST_KANJI = 3
const MORE_KANJI = 10

interface Props {
  family: SoundFamily
  onOpenKanji: (kanjiId: number) => void
}

function SoundFamilyPanel(props: Props): React.JSX.Element {
  const { family, onOpenKanji } = props
  const { component, sound, members } = family
  const { formatMessage } = useIntl()
  const [shownCount, setShownCount] = useState(FIRST_KANJI)

  const shown = members.slice(0, shownCount)
  const words = useQuery(
    () =>
      repo.words.findWithSound(
        shown.map(({ id }) => id),
        sound,
      ),
    [members, shownCount],
  )

  return (
    <Panel title={formatMessage({ id: messages.explore.soundFamily })}>
      <AppText style={styles.hint}>
        {formatMessage(
          { id: messages.explore.soundHint },
          { part: component, sound },
        )}
      </AppText>
      <View>
        {shown.map(({ id, literal }) => {
          const word = words?.get(id)
          return (
            <Pressable
              key={id}
              style={styles.row}
              accessibilityRole="button"
              onPress={() => onOpenKanji(id)}
            >
              <JapaneseText style={styles.literal}>{literal}</JapaneseText>
              <JapaneseText style={styles.word}>{word?.text}</JapaneseText>
              <AppText style={styles.kana} accessibilityLanguage="ja">
                {word?.kana}
              </AppText>
            </Pressable>
          )
        })}
      </View>
      {shownCount < members.length ? (
        <ShowMore onPress={() => setShownCount(shownCount + MORE_KANJI)} />
      ) : null}
    </Panel>
  )
}

const styles = StyleSheet.create((theme) => ({
  hint: {
    ...theme.typeface("medium", 15, "body"),
    color: theme.colors.text,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 52,
  },
  literal: {
    ...theme.typeface("study", 32, "title"),
    color: theme.colors.primary,
  },
  word: {
    ...theme.typeface("study", 21, "title"),
    minWidth: 64,
  },
  kana: {
    ...theme.typeface("medium", 16, "body"),
    flex: 1,
    color: theme.colors.text,
  },
}))

export default SoundFamilyPanel
