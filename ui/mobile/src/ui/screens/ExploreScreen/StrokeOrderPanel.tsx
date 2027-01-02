import React, { useState } from "react"
import { View } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import Svg, { Path } from "react-native-svg"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import IconButton from "@ui/fragments/IconButton"
import Panel from "./Panel"

const DRAWING_SIZE = 220
// The dataset draws all strokes on a canvas of this size.
const CANVAS_SIZE = 109
const STROKE_WIDTH = 5
const ICON_SIZE = 20

function StrokeOrderPanel(props: { strokes: string[] }): React.JSX.Element {
  const { strokes } = props
  const { formatMessage } = useIntl()
  const { theme } = useUnistyles()
  const { colors } = theme
  const [current, setCurrent] = useState(0)

  const isFirst = current === 0
  const isLast = current === strokes.length - 1
  const pickColor = (index: number) => {
    if (index === current) {
      return colors.primary
    }
    return index < current ? colors.text : colors.divider
  }
  const drawing = strokes.map((path, index) => ({
    path,
    index,
    color: pickColor(index),
  }))
  // Draws the later strokes first, so that they never cover the current one.
  const layers = [
    ...drawing.slice(current + 1),
    ...drawing.slice(0, current + 1),
  ]
  const position = formatMessage(
    { id: messages.explore.strokePosition },
    { position: current + 1, total: strokes.length },
  )

  return (
    <Panel title={formatMessage({ id: messages.explore.strokeOrder })}>
      <View style={styles.drawing}>
        <Svg
          width={DRAWING_SIZE}
          height={DRAWING_SIZE}
          viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
        >
          {layers.map(({ path, index, color }) => (
            <Path
              key={index}
              d={path}
              fill="none"
              stroke={color}
              strokeWidth={STROKE_WIDTH}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
      </View>
      <View style={styles.controls}>
        <IconButton
          style={[styles.button, styles.previous]}
          icon="previous"
          label={formatMessage({ id: messages.explore.previousStroke })}
          color={isFirst ? colors.disabled : colors.primaryDark}
          iconSize={ICON_SIZE}
          isDisabled={isFirst}
          onPress={() => setCurrent(current - 1)}
        />
        <AppText style={styles.position} accessibilityLiveRegion="polite">
          {position}
        </AppText>
        <IconButton
          style={[styles.button, isLast ? styles.previous : styles.next]}
          icon="next"
          label={formatMessage({ id: messages.explore.nextStroke })}
          color={isLast ? colors.disabled : colors.onPrimary}
          iconSize={ICON_SIZE}
          isDisabled={isLast}
          onPress={() => setCurrent(current + 1)}
        />
      </View>
    </Panel>
  )
}

const styles = StyleSheet.create((theme) => ({
  drawing: {
    alignSelf: "center",
    borderRadius: 20,
    backgroundColor: theme.colors.background,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    justifyContent: "space-between",
    width: 240,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  previous: {
    backgroundColor: theme.colors.background,
  },
  next: {
    backgroundColor: theme.colors.primary,
  },
  position: {
    ...theme.typeface("bold", 15, "body"),
    color: theme.colors.text,
  },
}))

export default StrokeOrderPanel
