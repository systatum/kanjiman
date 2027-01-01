import React, { useEffect, useState } from "react"
import { Pressable, View } from "react-native"
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated"
import { scheduleOnRN } from "react-native-worklets"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"
import { TAP_MOTION } from "@ui/motion"

/** Shows the translations on one line. A tap turns a line that is cut off into a list. */
function Glosses(props: { glosses: string[] }): React.JSX.Element {
  const { glosses } = props
  const [isCutOff, setIsCutOff] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  // Keeps the list while it turns back into a line.
  const [isListMounted, setIsListMounted] = useState(false)
  const openness = useSharedValue(0)
  const lineHeight = useSharedValue(0)
  const listHeight = useSharedValue(0)

  useEffect(() => {
    if (!isOpen) {
      openness.value = withTiming(0, TAP_MOTION, (isFinished) => {
        if (isFinished) {
          scheduleOnRN(setIsListMounted, false)
        }
      })
    } else if (listHeight.value > 0) {
      // Opens again right away if the list is still closing.
      openness.value = withTiming(1, TAP_MOTION)
    }
  }, [isOpen, openness, listHeight])

  useEffect(() => {
    if (!isListMounted) {
      listHeight.value = 0
    }
  }, [isListMounted, listHeight])

  const toggle = () => {
    setIsOpen(!isOpen)
    setIsListMounted(true)
  }
  const startWithList = (height: number) => {
    listHeight.value = height
    if (isOpen) {
      openness.value = withTiming(1, TAP_MOTION)
    }
  }

  const windowStyle = useAnimatedStyle(() => {
    const growth = (listHeight.value - lineHeight.value) * openness.value
    return openness.value > 0 ? { height: lineHeight.value + growth } : {}
  })
  const lineStyle = useAnimatedStyle(() => ({ opacity: 1 - openness.value }))
  const listStyle = useAnimatedStyle(() => ({ opacity: openness.value }))

  const line = glosses.join(", ")
  return (
    <Pressable
      accessibilityRole={isCutOff ? "button" : "text"}
      accessibilityState={isCutOff ? { expanded: isOpen } : undefined}
      accessibilityLabel={line}
      disabled={!isCutOff}
      onPress={toggle}
    >
      <Animated.View style={[styles.window, windowStyle]}>
        <Animated.View
          style={lineStyle}
          onLayout={({ nativeEvent }) => {
            lineHeight.value = nativeEvent.layout.height
          }}
        >
          <AppText style={styles.text} numberOfLines={1}>
            {line}
          </AppText>
        </Animated.View>
        {isListMounted ? (
          <Animated.View
            style={[styles.overlay, listStyle]}
            onLayout={({ nativeEvent }) =>
              startWithList(nativeEvent.layout.height)
            }
          >
            {glosses.map((gloss, index) => (
              <View key={gloss} style={styles.item}>
                <AppText style={styles.text}>{`${index + 1}.`}</AppText>
                <AppText style={[styles.text, styles.itemText]}>
                  {gloss}
                </AppText>
              </View>
            ))}
          </Animated.View>
        ) : null}
        {/* Counts the lines without a limit, since a cut off text reports only one. */}
        <AppText
          style={[styles.text, styles.overlay, styles.measure]}
          onTextLayout={({ nativeEvent }) =>
            setIsCutOff(nativeEvent.lines.length > 1)
          }
        >
          {line}
        </AppText>
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create((theme) => ({
  window: {
    overflow: "hidden",
  },
  text: {
    ...theme.typeface("medium", 16, "body"),
    color: theme.colors.textSecondary,
  },
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  measure: {
    opacity: 0,
  },
  item: {
    flexDirection: "row",
    gap: 6,
  },
  itemText: {
    flex: 1,
  },
}))

export default Glosses
