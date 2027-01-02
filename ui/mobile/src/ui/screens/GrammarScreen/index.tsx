import React, { useEffect, useRef, type ComponentRef } from "react"
import { ScrollView, View } from "react-native"
import type { NativeStackScreenProps } from "@react-navigation/native-stack"
import { StyleSheet } from "react-native-unistyles"
import { repo } from "@db/repo"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import GrammarPattern from "@ui/fragments/GrammarPattern"
import ListPager from "@ui/fragments/ListPager"
import Meaning from "@ui/fragments/Meaning"
import Screen from "@ui/fragments/Screen"
import ScreenHeader from "@ui/fragments/ScreenHeader"
import type { RootStackParamList } from "@ui/router"
import { useQuery } from "@ui/useQuery"

type Props = NativeStackScreenProps<RootStackParamList, "Grammar">

/** Shows a pattern with all of its meanings, how to use them, and examples. */
function GrammarScreen(props: Props): React.JSX.Element {
  const { navigation, route } = props
  const { grammarId, level } = route.params
  const { formatMessage } = useIntl()
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null)

  const grammar = useQuery(() => repo.grammar.findById(grammarId), [grammarId])
  const place = useQuery(
    async () =>
      level === undefined
        ? undefined
        : repo.grammar.findPlace(grammarId, level),
    [grammarId, level],
  )

  // Starts at the top again when the arrows bring other grammar.
  useEffect(() => {
    scrollView.current?.scrollTo({ y: 0, animated: false })
  }, [grammar?.id])

  const title = formatMessage({ id: messages.levelDetails.grammar })
  const pager = place ? (
    <ListPager
      place={place}
      onOpen={(id) => navigation.setParams({ grammarId: id })}
    />
  ) : null

  return (
    <Screen header={<ScreenHeader title={title} actions={pager} />}>
      {grammar ? (
        <ScrollView ref={scrollView} contentContainerStyle={styles.content}>
          <View style={styles.heading}>
            <GrammarPattern pattern={grammar.pattern} kana={grammar.kana} />
          </View>
          <View style={styles.meanings}>
            {grammar.meanings.map((meaning) => (
              <Meaning
                key={meaning.id}
                meaning={meaning}
                forms={grammar.forms}
                onPress={() =>
                  navigation.navigate("Examples", { meaningId: meaning.id })
                }
              />
            ))}
          </View>
        </ScrollView>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create((theme, rt) => ({
  content: {
    paddingBottom: theme.spacing.screen + rt.insets.bottom,
    paddingHorizontal: theme.spacing.screen,
  },
  heading: {
    paddingTop: 8,
    paddingBottom: 15,
  },
  meanings: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.dividerPink,
  },
}))

export default GrammarScreen
