import React, { useEffect, useRef, useState } from "react"
import { Pressable, View } from "react-native"
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"
import Icon from "@ui/fragments/Icon"
import { TAP_MOTION } from "@ui/motion"

const ARROW_SIZE = 20
// Counts only real content, since an empty one still has its border.
const MIN_CONTENT_HEIGHT = 2

const AnimatedText = Animated.createAnimatedComponent(AppText)

interface Props {
  title: string
  /** Hints at the content, such as the first meanings. */
  summary: string
  /** Names the level of the content, such as N5. */
  level?: string
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
}

/**
 * Opens and closes with one movement: the content slides, the arrow turns and the colors
 * of the header fade. Jumps to the end if the phone is set to reduce motion.
 */
function Accordion(props: Props): React.JSX.Element {
  const { title, summary, level, isOpen, onToggle, children } = props
  const { theme } = useUnistyles()
  const { onPrimary, primary, primaryPale, text } = theme.colors
  const label = [title, level, summary].filter(Boolean).join(", ")
  // Keeps the content while it slides away.
  const [isMounted, setIsMounted] = useState(isOpen)
  const openness = useSharedValue(isOpen ? 1 : 0)
  const windowHeight = useSharedValue(0)
  const contentHeight = useRef(0)
  // Shows the first content at once if it opens together with the screen.
  const isInstant = useRef(isOpen)

  if (isOpen && !isMounted) {
    setIsMounted(true)
  }

  useEffect(() => {
    openness.value = withTiming(isOpen ? 1 : 0, TAP_MOTION)
    if (isOpen) {
      // Opens again right away if the content is still sliding shut.
      windowHeight.value = withTiming(contentHeight.current, TAP_MOTION)
      return
    }
    isInstant.current = false
    windowHeight.value = withTiming(0, TAP_MOTION, (isFinished) => {
      if (isFinished) {
        scheduleOnRN(setIsMounted, false)
      }
    })
  }, [isOpen, openness, windowHeight])

  useEffect(() => {
    if (!isMounted) {
      contentHeight.current = 0
    }
  }, [isMounted])

  const fitContent = (height: number) => {
    contentHeight.current = height
    if (!isOpen || height < MIN_CONTENT_HEIGHT) {
      return
    }
    windowHeight.value = isInstant.current
      ? height
      : withTiming(height, TAP_MOTION)
    isInstant.current = false
  }

  const headerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      openness.value,
      [0, 1],
      [primaryPale, primary],
    ),
  }))
  const textStyle = useAnimatedStyle(() => ({
    color: interpolateColor(openness.value, [0, 1], [text, onPrimary]),
  }))
  const arrowStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${openness.value * 180}deg` }],
  }))
  const openArrowStyle = useAnimatedStyle(() => ({ opacity: openness.value }))
  const windowStyle = useAnimatedStyle(() => ({
    height: windowHeight.value,
  }))
  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(openness.value, [0, 0.3, 1], [0, 0.2, 1]),
  }))

  return (
    <View style={styles.accordion}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={label}
        onPress={onToggle}
      >
        <Animated.View style={[styles.header, headerStyle]}>
          <AnimatedText style={[styles.title, textStyle]}>{title}</AnimatedText>
          <AnimatedText style={[styles.summary, textStyle]} numberOfLines={1}>
            {summary}
          </AnimatedText>
          {level ? (
            <AnimatedText style={[styles.level, textStyle]}>
              {level}
            </AnimatedText>
          ) : null}
          <Animated.View style={arrowStyle}>
            <Icon name="expand" size={ARROW_SIZE} color={text} />
            <Animated.View style={[styles.openArrow, openArrowStyle]}>
              <Icon name="expand" size={ARROW_SIZE} color={onPrimary} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Pressable>
      {isMounted ? (
        <Animated.View style={[styles.window, windowStyle]}>
          <Animated.View
            style={[styles.measured, contentStyle]}
            onLayout={({ nativeEvent }) =>
              fitContent(nativeEvent.layout.height)
            }
          >
            <View style={styles.content}>{children}</View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  accordion: {
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: theme.colors.primaryPale,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    paddingHorizontal: 16,
    gap: 14,
  },
  title: {
    ...theme.typeface("black", 21, "body"),
    flexShrink: 1,
  },
  summary: {
    ...theme.typeface("medium", 15, "body"),
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    // Stays readable beside a long title, which then breaks into two lines.
    minWidth: "30%",
    textAlign: "right",
  },
  level: {
    ...theme.typeface("bold", 14, "body"),
  },
  openArrow: {
    position: "absolute",
  },
  window: {
    overflow: "hidden",
  },
  // Takes its full height at any time, so that it can be measured while it is hidden.
  measured: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  // Lets one point of the background show around the content, as its border.
  content: {
    overflow: "hidden",
    marginHorizontal: 1,
    marginBottom: 1,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
  },
}))

export default Accordion
