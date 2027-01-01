import React, { useState } from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import type { WordDetails, WordReading } from "@constants/records/WordRecord"
import Accordion from "@ui/fragments/Accordion"
import Meaning from "@ui/fragments/Meaning"
import UsuallyKana from "@ui/fragments/UsuallyKana"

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
          {reading.isUsuallyKana ? <UsuallyKana /> : null}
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

const styles = StyleSheet.create({
  readings: {
    gap: 10,
  },
})

export default WordReadings
