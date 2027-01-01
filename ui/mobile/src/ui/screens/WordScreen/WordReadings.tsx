import React, { useState } from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import type { Level } from "@constants/levels"
import type { WordDetails, WordReading } from "@constants/records/WordRecord"
import Accordion from "@ui/fragments/Accordion"
import Meaning from "@ui/fragments/Meaning"
import UsuallyKana from "@ui/fragments/UsuallyKana"

interface Props {
  word: WordDetails
  /** Names the level whose list the learner came from. */
  level?: Level
  onOpenExamples: (meaningId: number) => void
}

/** Takes the first gloss of each meaning, such as living thing, biology. */
function summarize(reading: WordReading): string {
  return reading.meanings.map(({ glosses }) => glosses[0]).join(", ")
}

/** Finds the reading that the list showed, such as ひと for 一 in N2. */
function findListedReading(
  readings: WordReading[],
  level?: Level,
): WordReading | undefined {
  const listed = readings.find(
    ({ levels }) => level !== undefined && levels.includes(level),
  )
  return listed ?? readings[0]
}

/** Shows each reading of a word as an accordion, with the one of the list open. */
function WordReadings(props: Props): React.JSX.Element {
  const { word, level, onOpenExamples } = props
  const [openIds, setOpenIds] = useState(() => {
    const reading = findListedReading(word.readings, level)
    return reading ? [reading.id] : []
  })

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
          level={reading.level.jlpt}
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
