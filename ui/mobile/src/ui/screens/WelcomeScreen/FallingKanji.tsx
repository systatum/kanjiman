import React, { useEffect, useState } from "react"
import { useWindowDimensions, View } from "react-native"
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import JapaneseText from "@ui/fragments/JapaneseText"

// Lists them here, since the dictionary is still empty when they fall.
const KANJI = [
  ..."日月火水木金土山川田人口目手足力子女学校先生本雨空花犬車電話",
]
const MIN_SIZE = 22
const MAX_SIZE = 58
const MIN_DURATION = 5_500
const MAX_DURATION = 8_000
const MAX_TILT = 24
const GOLDEN_RATIO = 0.618_034
// Starts over after an hour, which nobody waits for.
const CLOCK_DURATION = 3_600_000

interface Drop {
  literal: string
  size: number
  color: string
  /** Tells how long one fall takes, in milliseconds. */
  duration: number
  delay: number
  index: number
}

function pickBetween(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

function createDrops(shades: string[]): Drop[] {
  const stops = shades.map((_, index) => index)
  return KANJI.map((literal, index) => {
    const duration = pickBetween(MIN_DURATION, MAX_DURATION)
    return {
      literal,
      size: pickBetween(MIN_SIZE, MAX_SIZE),
      color: interpolateColor(
        pickBetween(0, shades.length - 1),
        stops,
        shades,
      ) as string,
      duration,
      // Lets them come one after the other instead of all in one row.
      delay: (index / KANJI.length) * duration,
      index,
    }
  })
}

/**
 * Returns a place from 0 to 1. Steps by the golden ratio, which keeps kanji apart that
 * fall one after the other.
 */
function findPlace(index: number, fall: number): number {
  "worklet"
  const steps = (index + fall * KANJI.length) * GOLDEN_RATIO
  return steps - Math.floor(steps)
}

interface FallingProps {
  drop: Drop
  clock: SharedValue<number>
}

/** Falls again and again, each time from another place at the top. */
function Falling(props: FallingProps): React.JSX.Element {
  const { clock, drop } = props
  const { literal, size, color, duration, delay, index } = drop
  const { width, height } = useWindowDimensions()
  const style = useAnimatedStyle(() => {
    const falls = (clock.value - delay) / duration
    const fall = Math.floor(falls)
    const progress = falls - fall
    const place = findPlace(index, fall)
    const tilt = (place * 2 - 1) * MAX_TILT
    return {
      opacity:
        falls < 0 ? 0 : interpolate(progress, [0, 0.1, 0.5, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: place * (width - size) },
        { translateY: interpolate(progress, [0, 1], [-size, height]) },
        { rotate: `${tilt * (1 - progress * 2)}deg` },
      ],
    }
  })
  return (
    <Animated.View style={[styles.drop, style]}>
      <JapaneseText
        isFixedSize
        style={{ color, fontSize: size, lineHeight: size * 1.5 }}
      >
        {literal}
      </JapaneseText>
    </Animated.View>
  )
}

/** Lets kanji rain behind the screen, from pink to crimson like the mastery colors. */
function FallingKanji(): React.JSX.Element | null {
  const { theme } = useUnistyles()
  const [drops] = useState(() => createDrops(Object.values(theme.mastery)))
  const isMotionReduced = useReducedMotion()
  const clock = useSharedValue(0)

  useEffect(() => {
    // Runs outside of JavaScript, which is busy with filling the dictionary.
    clock.value = withRepeat(
      withTiming(CLOCK_DURATION, {
        duration: CLOCK_DURATION,
        easing: Easing.linear,
      }),
      -1,
    )
  }, [clock])

  if (isMotionReduced) {
    return null
  }
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {drops.map((drop) => (
        <Falling key={drop.literal} drop={drop} clock={clock} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  drop: {
    position: "absolute",
    top: 0,
    left: 0,
  },
})

export default FallingKanji
