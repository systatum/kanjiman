import React, { useState } from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import type { WordDetails, WordReading } from "@db/repo/WordsRepo"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import Accordion from "@ui/fragments/Accordion"
import AppText from "@ui/fragments/AppText"
import Meaning from "@ui/fragments/Meaning"

interface Props {
  word: WordDetails
  onOpenExamples: (meaningId: number) => void
}

/** Takes the first gloss of each meaning, such as living thing, biology. */
function summarize(reading: WordReading): string {
  return reading.meanings.map(({ glosses }) => glosses[0]).join(", ")
}

/** Shows each reading of a word as an accordion, with the first one open. */
function WordReadings(props: Props): React.JSX.Element {
  const { word, onOpenExamples } = props
  const { formatMessage } = useIntl()
  const [openIds, setOpenIds] = useState(() =>
    word.readings.slice(0, 1).map(({ id }) => id),
  )

  const toggle = (id: number) =>
    setOpenIds((ids) =>
      ids.includes(id) ? ids.filter((openId) => openId !== id) : [...ids, id],
    )

  return (
    <View style={styles.readings}>
      {word.readings.map((reading) => (
        <Accordion
          key={reading.id}
          title={reading.kana.join(", ")}
          summary={summarize(reading)}
          isOpen={openIds.includes(reading.id)}
          onToggle={() => toggle(reading.id)}
        >
          {reading.isUsuallyKana ? (
            <AppText style={styles.note}>
              {formatMessage({ id: messages.word.usuallyKana })}
            </AppText>
          ) : null}
          {reading.meanings.map((meaning) => (
            <Meaning
              key={meaning.id}
              meaning={meaning}
              forms={[word.text, ...reading.spellings, ...reading.kana]}
              onPress={() => onOpenExamples(meaning.id)}
            />
          ))}
        </Accordion>
      ))}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  readings: {
    gap: 10,
  },
  note: {
    ...theme.typeface("medium", 14, "body"),
    paddingVertical: 8,
    paddingHorizontal: 16,
    color: theme.colors.textSecondary,
    backgroundColor: theme.colors.background,
  },
}))

export default WordReadings
