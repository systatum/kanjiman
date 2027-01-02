import React, { useEffect } from "react"
import { View } from "react-native"
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"
import { SvgXml } from "react-native-svg"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"
import appIcon from "./app-icon.svg"

const ICON_SIZE = 128

// Tell when each part happens, in milliseconds.
const TYPING_START = 500
const TIME_PER_LETTER = 140
const SWIRL_START = 2_400
const SWIRL_END = 3_300
const LOGO_START = 3_150
const LOGO_END = 3_800

const SWIRL_TURNS = 2

interface LetterProps {
  letter: string
  index: number
  time: SharedValue<number>
}

function Letter(props: LetterProps): React.JSX.Element {
  const { letter, index, time } = props
  const style = useAnimatedStyle(() => ({
    opacity: time.value >= TYPING_START + index * TIME_PER_LETTER ? 1 : 0,
  }))
  return (
    <Animated.View style={style}>
      <AppText style={styles.letter}>{letter}</AppText>
    </Animated.View>
  )
}

interface Props {
  name: string
  onEnd: () => void
}

/** Types the name of the app, lets it swirl away, and pops up the logo in its place. */
function Intro(props: Props): React.JSX.Element {
  const { name, onEnd } = props
  const time = useSharedValue(0)

  useEffect(() => {
    time.value = withTiming(
      LOGO_END,
      { duration: LOGO_END, easing: Easing.linear },
      (isFinished) => {
        if (isFinished) {
          scheduleOnRN(onEnd)
        }
      },
    )
    // Plays once, even if the screen draws again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const nameStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      time.value,
      [SWIRL_START, SWIRL_END],
      [0, 1],
      Extrapolation.CLAMP,
    )
    const pull = progress * progress
    return {
      opacity: 1 - pull,
      transform: [
        { rotate: `${pull * SWIRL_TURNS * 360}deg` },
        { scale: 1 - pull },
      ],
    }
  })

  const logoStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      time.value,
      [LOGO_START, LOGO_END],
      [0, 1],
      Extrapolation.CLAMP,
    )
    return {
      opacity: progress > 0 ? 1 : 0,
      // Grows a little too large first, which makes it pop.
      transform: [
        { scale: interpolate(progress, [0, 0.5, 0.75, 1], [0, 1.18, 0.95, 1]) },
      ],
    }
  })

  return (
    <View
      style={styles.stage}
      accessible
      accessibilityRole="header"
      accessibilityLabel={name}
    >
      <Animated.View style={[styles.name, nameStyle]}>
        {[...name].map((letter, index) => (
          <Letter key={index} letter={letter} index={index} time={time} />
        ))}
      </Animated.View>
      <Animated.View style={[styles.logo, logoStyle]}>
        <SvgXml xml={appIcon} width={ICON_SIZE} height={ICON_SIZE} />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  stage: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: ICON_SIZE,
  },
  name: {
    position: "absolute",
    flexDirection: "row",
  },
  letter: {
    ...theme.typeface("black", 46, "title"),
    color: theme.colors.primary,
  },
  logo: {
    borderRadius: 28,
    overflow: "hidden",
  },
}))

export default Intro
