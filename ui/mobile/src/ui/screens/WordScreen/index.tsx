import React, { useEffect, useRef, type ComponentRef } from "react"
import { Animated, useWindowDimensions, ScrollView } from "react-native"
import type { NativeStackScreenProps } from "@react-navigation/native-stack"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import { repo } from "@db/repo"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"
import ListPager from "@ui/fragments/ListPager"
import Screen from "@ui/fragments/Screen"
import ScreenHeader from "@ui/fragments/ScreenHeader"
import type { RootStackParamList } from "@ui/router"
import { useQuery } from "@ui/useQuery"
import { useReduceMotion } from "@ui/useReduceMotion"
import LargeWord from "./LargeWord"
import WordReadings from "./WordReadings"

const MAX_WORD_SIZE = 84
const MIN_WORD_SIZE = 28
/** Tells how far the learner scrolls until the large word is gone. */
const COLLAPSE_DISTANCE = 120
const COLLAPSED_SCALE = 0.4

type Props = NativeStackScreenProps<RootStackParamList, "Word">

/** Fits a word on one line. A Japanese character is as wide as its font size. */
function fitWordSize(text: string, width: number): number {
  const size = Math.floor(width / [...text].length)
  return Math.min(MAX_WORD_SIZE, Math.max(MIN_WORD_SIZE, size))
}

/** Ties the large word and the title in the header to the scroll position. */
function createMotion(scroll: Animated.Value, isReduced: boolean) {
  const fadeStart = isReduced ? COLLAPSE_DISTANCE - 1 : COLLAPSE_DISTANCE / 2
  const title = {
    opacity: scroll.interpolate({
      inputRange: [fadeStart, COLLAPSE_DISTANCE],
      outputRange: [0, 1],
      extrapolate: "clamp",
    }),
  }
  if (isReduced) {
    return { title, word: {} }
  }
  const scale = scroll.interpolate({
    inputRange: [0, COLLAPSE_DISTANCE],
    outputRange: [1, COLLAPSED_SCALE],
    extrapolate: "clamp",
  })
  const opacity = scroll.interpolate({
    inputRange: [0, COLLAPSE_DISTANCE],
    outputRange: [1, 0],
    extrapolate: "clamp",
  })
  return {
    title,
    word: {
      opacity,
      transform: [{ scale }],
    },
  }
}

function WordScreen(props: Props): React.JSX.Element {
  const { navigation, route } = props
  const { wordId, level } = route.params
  const { formatMessage } = useIntl()
  const { theme } = useUnistyles()
  const { width } = useWindowDimensions()
  const isMotionReduced = useReduceMotion()
  const scroll = useRef(new Animated.Value(0)).current
  const scrollView = useRef<ComponentRef<typeof ScrollView>>(null)

  const word = useQuery(() => repo.words.findById(wordId), [wordId])
  const place = useQuery(
    async () =>
      level === undefined ? undefined : repo.words.findPlace(wordId, level),
    [wordId, level],
  )

  // Starts at the top again when the arrows bring another word.
  useEffect(() => {
    scrollView.current?.scrollTo({ y: 0, animated: false })
    scroll.setValue(0)
  }, [word?.id, scroll])

  const motion = createMotion(scroll, isMotionReduced)

  // Hides the title from screen readers, which already read the large word.
  const title = (
    <Animated.View
      style={[styles.title, motion.title]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <JapaneseText
        style={styles.titleText}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        numberOfLines={1}
      >
        {word?.text}
      </JapaneseText>
    </Animated.View>
  )
  const pager = place ? (
    <ListPager
      place={place}
      onOpen={(id) => navigation.setParams({ wordId: id })}
    />
  ) : null

  const wordSize = fitWordSize(
    word?.text ?? "",
    width - 2 * theme.spacing.screen,
  )
  const openExamples = (meaningId: number) =>
    navigation.navigate("Examples", { meaningId })

  return (
    <Screen header={<ScreenHeader title={title} actions={pager} />}>
      {word ? (
        <Animated.ScrollView
          ref={scrollView}
          contentContainerStyle={styles.content}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scroll } } }],
            { useNativeDriver: true },
          )}
        >
          <Animated.View style={[styles.heading, motion.word]}>
            <LargeWord
              word={word}
              style={styles.word(wordSize)}
              onOpenKanji={(kanjiId) => navigation.push("Explore", { kanjiId })}
            />
            <AppText style={styles.count}>
              {formatMessage(
                { id: messages.word.readingCount },
                { count: word.readings.length },
              )}
            </AppText>
          </Animated.View>
          <WordReadings
            key={word.id}
            word={word}
            level={level}
            onOpenExamples={openExamples}
          />
        </Animated.ScrollView>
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
    alignItems: "center",
    paddingTop: 14,
    paddingBottom: 15,
  },
  word: (size: number) => ({
    ...theme.typeface("study", size, "title"),
    color: theme.colors.primary,
    textAlign: "center",
  }),
  count: {
    ...theme.typeface("medium", 15, "body"),
    marginTop: 4,
    color: theme.colors.textSecondary,
  },
  title: {
    flex: 1,
  },
  titleText: {
    ...theme.typeface("study", 24, "title"),
    color: theme.colors.primary,
  },
}))

export default WordScreen
