import React, { useState } from "react"
import { View } from "react-native"
import type { NativeStackScreenProps } from "@react-navigation/native-stack"
import { StyleSheet } from "react-native-unistyles"
import { repo } from "@db/repo"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import Screen from "@ui/fragments/Screen"
import ScreenHeader from "@ui/fragments/ScreenHeader"
import Tabs, { type Tab } from "@ui/fragments/Tabs"
import type { RootStackParamList } from "@ui/router"
import { useQuery } from "@ui/useQuery"
import KanjiGrid from "./KanjiGrid"
import WordList from "./WordList"

type Props = NativeStackScreenProps<RootStackParamList, "LevelDetails">

const LevelTab = {
  WORDS: "words",
  KANJI: "kanji",
} as const

type LevelTab = (typeof LevelTab)[keyof typeof LevelTab]

function LevelDetailsScreen(props: Props): React.JSX.Element {
  const { navigation, route } = props
  const { level, title } = route.params
  const { formatMessage } = useIntl()
  const [activeTab, setActiveTab] = useState<LevelTab>(LevelTab.WORDS)

  const words = useQuery(() => repo.words.findByLevel(level), [level])
  const kanji = useQuery(() => repo.kanji.findByLevel(level), [level])

  const openWord = (wordId: number) =>
    navigation.navigate("Word", { wordId, level })

  const openKanji = (kanjiId: number) =>
    navigation.navigate("Explore", { kanjiId, level })

  const tabs: Tab<LevelTab>[] = [
    {
      key: LevelTab.WORDS,
      label: formatMessage({ id: messages.levelDetails.words }),
    },
    {
      key: LevelTab.KANJI,
      label: formatMessage({ id: messages.levelDetails.kanji }),
    },
  ]

  const header = (
    <>
      <ScreenHeader title={title} />
      <Tabs tabs={tabs} activeKey={activeTab} onChange={setActiveTab} />
    </>
  )

  // Hides the other tab instead of removing it, so that it keeps its scroll position.
  const isWordsActive = activeTab === LevelTab.WORDS
  return (
    <Screen header={header} hasTabBar>
      <View style={isWordsActive ? styles.active : styles.hidden}>
        {words ? <WordList words={words} onOpen={openWord} /> : null}
      </View>
      <View style={isWordsActive ? styles.hidden : styles.active}>
        {kanji ? <KanjiGrid kanji={kanji} onOpen={openKanji} /> : null}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  active: {
    flex: 1,
  },
  hidden: {
    display: "none",
  },
})

export default LevelDetailsScreen
