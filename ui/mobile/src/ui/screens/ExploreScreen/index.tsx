import React from "react"
import { ScrollView } from "react-native"
import type { NativeStackScreenProps } from "@react-navigation/native-stack"
import { StyleSheet } from "react-native-unistyles"
import { repo } from "@db/repo"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import ListPager from "@ui/fragments/ListPager"
import Screen from "@ui/fragments/Screen"
import ScreenHeader from "@ui/fragments/ScreenHeader"
import type { RootStackParamList } from "@ui/router"
import { useQuery } from "@ui/useQuery"
import KanjiSummary from "./KanjiSummary"
import ReadingGroup from "./ReadingGroup"

type Props = NativeStackScreenProps<RootStackParamList, "Explore">

/** Loads everything at once, so that the words never belong to another kanji. */
async function loadKanji(kanjiId: number) {
  const [kanji, groups] = await Promise.all([
    repo.kanji.findById(kanjiId),
    repo.kanji.findWordGroups(kanjiId),
  ])
  return kanji && { kanji, groups }
}

function ExploreScreen(props: Props): React.JSX.Element {
  const { navigation, route } = props
  const { kanjiId, level } = route.params
  const { formatMessage } = useIntl()

  const entry = useQuery(() => loadKanji(kanjiId), [kanjiId])
  const place = useQuery(
    async () =>
      level === undefined ? undefined : repo.kanji.findPlace(kanjiId, level),
    [kanjiId, level],
  )

  const pager = place ? (
    <ListPager
      place={place}
      onOpen={(id) => navigation.setParams({ kanjiId: id })}
    />
  ) : null
  const header = (
    <ScreenHeader
      title={formatMessage({ id: messages.explore.title })}
      actions={pager}
    />
  )

  return (
    <Screen header={header}>
      {entry ? (
        // Starts over for another kanji: at the top, with the first reading open.
        <ScrollView key={entry.kanji.id} contentContainerStyle={styles.content}>
          <KanjiSummary kanji={entry.kanji} />
          {entry.groups.map((group, index) => (
            <ReadingGroup
              key={group.sound ?? ""}
              group={group}
              isOpenAtFirst={index === 0}
              onOpenWord={(wordId) => navigation.push("Word", { wordId })}
              onOpenExamples={(meaningId) =>
                navigation.navigate("Examples", { meaningId })
              }
            />
          ))}
        </ScrollView>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    gap: 10,
    paddingTop: 8,
    paddingBottom: theme.spacing.screen + rt.insets.bottom,
    paddingHorizontal: theme.spacing.screen,
  },
}))

export default ExploreScreen
