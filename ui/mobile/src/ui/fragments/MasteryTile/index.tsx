import React from "react"
import { Pressable } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"
import { fitFontSize } from "./fitFontSize"

const LINE_HEIGHT = 1.2
const PADDING = 4
const BORDER_WIDTH = 1.5

interface Props {
  text: string
  width: number
  height: number
  fontSize: number
  /** Shows a short meaning below the text. */
  caption?: string
  /** Makes the tile a button. Leave it out inside a row that is one already. */
  onPress?: () => void
}

function MasteryTile(props: Props): React.JSX.Element {
  const { text, width, height, fontSize, caption, onPress } = props
  const fittingSize = fitFontSize(text, {
    width: width - 2 * (PADDING + BORDER_WIDTH),
    height: height - 2 * BORDER_WIDTH,
    fontSize,
    lineHeight: LINE_HEIGHT,
  })
  const lineHeight = Math.round(fittingSize * LINE_HEIGHT)
  return (
    <Pressable
      style={[styles.tile, { width, height }]}
      accessible={onPress !== undefined}
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
    >
      <JapaneseText
        style={[styles.text, { fontSize: fittingSize, lineHeight }]}
        isFixedSize
        numberOfLines={2}
      >
        {text}
      </JapaneseText>
      {caption ? (
        <AppText style={styles.caption} numberOfLines={1}>
          {caption}
        </AppText>
      ) : null}
    </Pressable>
  )
}

const styles = StyleSheet.create((theme) => ({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: PADDING,
    borderWidth: BORDER_WIDTH,
    borderColor: theme.colors.tileBorder,
    borderRadius: 12,
    backgroundColor: theme.colors.background,
  },
  text: {
    textAlign: "center",
  },
  caption: {
    ...theme.typeface("medium", 13, "body"),
    color: theme.colors.text,
  },
}))

export default MasteryTile
