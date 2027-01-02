import React from "react"
import { ScrollView, View } from "react-native"
import type { NativeStackScreenProps } from "@react-navigation/native-stack"
import { StyleSheet } from "react-native-unistyles"
import { KANJI_RAISE } from "@constants/fonts"
import { repo } from "@db/repo"
import type { MeaningExamples } from "@constants/records/ExampleRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import ExampleSentence from "@ui/fragments/ExampleSentence"
import GrammarPattern from "@ui/fragments/GrammarPattern"
import JapaneseText from "@ui/fragments/JapaneseText"
import Screen from "@ui/fragments/Screen"
import ScreenHeader from "@ui/fragments/ScreenHeader"
import type { RootStackParamList } from "@ui/router"
import { useQuery } from "@ui/useQuery"
import GlossList from "./GlossList"
import Glosses from "./Glosses"

const SENTENCE_SIZE = 19
const WORD_SIZE = 42

type Props = NativeStackScreenProps<RootStackParamList, "Examples">

function WordHeading(props: { meaning: MeaningExamples }): React.JSX.Element {
  const { word, kana, glosses } = props.meaning
  return (
    <View style={[styles.heading, styles.wordHeading]}>
      <JapaneseText
        style={styles.word}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {word}
      </JapaneseText>
      <View style={styles.details}>
        <AppText style={styles.reading}>{kana.join(", ")}</AppText>
        <Glosses glosses={glosses} />
      </View>
    </View>
  )
}

/** Gives the pattern the whole width, since grammar is longer than most words. */
function GrammarHeading(props: {
  meaning: MeaningExamples
}): React.JSX.Element {
  const { word, kana, glosses } = props.meaning
  return (
    <View style={styles.heading}>
      <GrammarPattern pattern={word} kana={kana[0]} />
      <GlossList glosses={glosses} />
    </View>
  )
}

function ExampleList(props: { meaning: MeaningExamples }): React.JSX.Element {
  const { meaning } = props
  const { word, isGrammar, kana, spellings, examples } = meaning
  // Leaves out the pattern, since no sentence has its wave dash.
  const forms = isGrammar ? spellings : [word, ...spellings, ...kana]
  const Heading = isGrammar ? GrammarHeading : WordHeading
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <Heading meaning={meaning} />
      {examples.map((example) => (
        <View key={example.id} style={styles.example}>
          <ExampleSentence
            example={example}
            forms={forms}
            size={SENTENCE_SIZE}
          />
        </View>
      ))}
    </ScrollView>
  )
}

function ExamplesScreen(props: Props): React.JSX.Element {
  const { meaningId } = props.route.params
  const { formatMessage } = useIntl()
  const meaning = useQuery(
    () => repo.examples.findByMeaning(meaningId),
    [meaningId],
  )
  const title = formatMessage({ id: messages.examples.title })
  return (
    <Screen header={<ScreenHeader title={title} />}>
      {meaning ? <ExampleList meaning={meaning} /> : null}
    </Screen>
  )
}

const styles = StyleSheet.create((theme, rt) => ({
  list: {
    paddingTop: 8,
    paddingBottom: theme.spacing.screen + rt.insets.bottom,
    paddingHorizontal: theme.spacing.screen,
  },
  heading: {
    marginBottom: 15,
  },
  wordHeading: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
  },
  // Spans the lines of the reading and the meaning beside it.
  word: {
    ...theme.typeface("study", WORD_SIZE, "title"),
    maxWidth: "50%",
    color: theme.colors.primary,
    transform: [{ translateY: -KANJI_RAISE * WORD_SIZE }],
  },
  details: {
    flex: 1,
  },
  reading: {
    ...theme.typeface("medium", 18, "body"),
    color: theme.colors.text,
  },
  example: {
    paddingTop: 14,
    paddingBottom: 12,
    paddingHorizontal: 5,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
  },
}))

export default ExamplesScreen
