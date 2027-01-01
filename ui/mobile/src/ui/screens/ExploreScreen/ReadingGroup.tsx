import React, { useState } from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { repo } from "@db/repo"
import type { WordGroup } from "@constants/records/KanjiRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import Accordion from "@ui/fragments/Accordion"
import WordReading from "@ui/fragments/WordReading"
import { useQuery } from "@ui/useQuery"
import ShowMore from "./ShowMore"

const FIRST_WORDS = 5
const MORE_WORDS = 10
const WORDS_IN_SUMMARY = 2

interface Props {
  group: WordGroup
  isOpenAtFirst: boolean
  onOpenWord: (wordId: number) => void
  onOpenExamples: (meaningId: number) => void
}

/** Shows the words of one reading. Loads their meanings once it is open. */
function ReadingGroup(props: Props): React.JSX.Element {
  const { group, isOpenAtFirst, onOpenWord, onOpenExamples } = props
  const { sound, words } = group
  const { formatMessage } = useIntl()
  const [isOpen, setIsOpen] = useState(isOpenAtFirst)
  // Keeps the words after closing, so that they can slide away.
  const [wasOpened, setWasOpened] = useState(isOpenAtFirst)
  const [shownCount, setShownCount] = useState(FIRST_WORDS)

  const readings = useQuery(async () => {
    const shownWords = words.slice(0, shownCount)
    return wasOpened
      ? repo.words.findReadings(shownWords.map(({ readingId }) => readingId))
      : undefined
  }, [words, wasOpened, shownCount])

  const toggle = () => {
    setIsOpen(!isOpen)
    setWasOpened(true)
  }

  const firstWords = words.slice(0, WORDS_IN_SUMMARY)
  const summary = firstWords.map(({ word }) => word).join("、")
  return (
    <Accordion
      title={sound ?? formatMessage({ id: messages.explore.specialReadings })}
      summary={summary}
      isOpen={isOpen}
      onToggle={toggle}
    >
      {readings?.map((reading) => (
        <WordReading
          key={reading.id}
          reading={reading}
          onOpenWord={() => onOpenWord(reading.wordId)}
          onOpenExamples={onOpenExamples}
        />
      ))}
      {readings && shownCount < words.length ? (
        <View style={styles.more}>
          <ShowMore onPress={() => setShownCount(shownCount + MORE_WORDS)} />
        </View>
      ) : null}
    </Accordion>
  )
}

const styles = StyleSheet.create((theme) => ({
  more: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.dividerPink,
    backgroundColor: theme.colors.background,
  },
}))

export default ReadingGroup
