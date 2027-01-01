import React from "react"
import { ScrollView, View } from "react-native"
import type { NativeStackScreenProps } from "@react-navigation/native-stack"
import { StyleSheet } from "react-native-unistyles"
import { repo } from "@db/repo"
import type { MeaningExamples } from "@constants/records/ExampleRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import ExampleSentence from "@ui/fragments/ExampleSentence"
import JapaneseText from "@ui/fragments/JapaneseText"
import Screen from "@ui/fragments/Screen"
import ScreenHeader from "@ui/fragments/ScreenHeader"
import type { RootStackParamList } from "@ui/router"
import { useQuery } from "@ui/useQuery"

const SENTENCE_SIZE = 19

type Props = NativeStackScreenProps<RootStackParamList, "Examples">

function ExampleList(props: { meaning: MeaningExamples }): React.JSX.Element {
  const { meaning } = props
  const { word, kana, spellings, glosses, examples } = meaning
  const forms = [word, ...spellings, ...kana]
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <View style={styles.heading}>
        <JapaneseText style={styles.word}>{word}</JapaneseText>
        <AppText style={styles.reading}>{kana.join(", ")}</AppText>
      </View>
      <AppText style={styles.gloss}>{glosses.join(", ")}</AppText>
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
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: 12,
  },
  word: {
    ...theme.typeface("study", 38, "title"),
    color: theme.colors.primary,
  },
  reading: {
    ...theme.typeface("black", 18, "body"),
    color: theme.colors.text,
  },
  gloss: {
    ...theme.typeface("medium", 16, "body"),
    marginBottom: 15,
    color: theme.colors.textSecondary,
  },
  example: {
    paddingTop: 14,
    paddingBottom: 12,
    // Leaves room for the bookmark beside the sentence.
    paddingRight: 40,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
  },
}))

export default ExamplesScreen
