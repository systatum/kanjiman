import React, { useState } from "react"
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
import PanelButtons, { PanelKind } from "./PanelButtons"
import PartsPanel from "./PartsPanel"
import ReadingGroup from "./ReadingGroup"
import SoundFamilyPanel from "./SoundFamilyPanel"
import StrokeOrderPanel from "./StrokeOrderPanel"

type Props = NativeStackScreenProps<RootStackParamList, "Explore">

/** Loads everything at once, so that the words never belong to another kanji. */
async function loadKanji(kanjiId: number) {
  const [kanji, groups, parts, strokes, family] = await Promise.all([
    repo.kanji.findById(kanjiId),
    repo.kanji.findWordGroups(kanjiId),
    repo.kanji.findParts(kanjiId),
    repo.kanji.findStrokes(kanjiId),
    repo.kanji.findSoundFamily(kanjiId),
  ])
  return (
    kanji && {
      kanji,
      groups,
      parts,
      strokes,
      family,
    }
  )
}

type Entry = NonNullable<Awaited<ReturnType<typeof loadKanji>>>

/** Lists the panels that are not empty, in the order of their icons. */
function findPanels({ parts, strokes, family }: Entry): PanelKind[] {
  const panels: PanelKind[] = []
  if (parts.length > 0) {
    panels.push(PanelKind.PARTS)
  }
  if (strokes.length > 0) {
    panels.push(PanelKind.STROKE_ORDER)
  }
  if (family && family.members.length > 0) {
    panels.push(PanelKind.SOUND_FAMILY)
  }
  return panels
}

function ExploreScreen(props: Props): React.JSX.Element {
  const { navigation, route } = props
  const { kanjiId, level } = route.params
  const { formatMessage } = useIntl()

  // Stays open while the learner moves to another kanji.
  const [panel, setPanel] = useState<PanelKind>()
  const entry = useQuery(() => loadKanji(kanjiId), [kanjiId])
  const place = useQuery(
    async () =>
      level === undefined ? undefined : repo.kanji.findPlace(kanjiId, level),
    [kanjiId, level],
  )

  const openKanji = (id: number) => navigation.push("Explore", { kanjiId: id })
  const openWord = (wordId: number) => navigation.push("Word", { wordId })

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
          <KanjiSummary kanji={entry.kanji}>
            <PanelButtons
              panels={findPanels(entry)}
              openPanel={panel}
              onChange={setPanel}
            />
          </KanjiSummary>
          {panel === PanelKind.PARTS && entry.parts.length > 0 ? (
            <PartsPanel
              kanjiId={entry.kanji.id}
              parts={entry.parts}
              onOpenKanji={openKanji}
              onOpenWord={openWord}
            />
          ) : null}
          {panel === PanelKind.STROKE_ORDER && entry.strokes.length > 0 ? (
            <StrokeOrderPanel strokes={entry.strokes} />
          ) : null}
          {panel === PanelKind.SOUND_FAMILY && entry.family?.members.length ? (
            <SoundFamilyPanel family={entry.family} onOpenKanji={openKanji} />
          ) : null}
          {entry.groups.map((group, index) => (
            <ReadingGroup
              key={group.sound ?? ""}
              group={group}
              isOpenAtFirst={index === 0}
              onOpenWord={openWord}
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
