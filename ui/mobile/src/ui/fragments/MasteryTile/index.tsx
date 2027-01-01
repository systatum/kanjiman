import React from "react"
import { Pressable } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"

const MIN_FONT_SIZE = 18
const LINE_HEIGHT = 1.2
const PADDING = 4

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

/** Shrinks a long word until one line holds it, or two lines once it gets too small. */
function fitFontSize(text: string, width: number, fontSize: number): number {
  const sizeOfOneLine = Math.floor((width - 2 * PADDING) / text.length)
  return Math.max(MIN_FONT_SIZE, Math.min(fontSize, sizeOfOneLine))
}

function MasteryTile(props: Props): React.JSX.Element {
  const { text, width, height, fontSize, caption, onPress } = props
  const fittingSize = fitFontSize(text, width, fontSize)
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
    borderWidth: 1.5,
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
