import React from "react"
import { FlatList, Pressable, View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import type { WordSummary } from "@constants/records/WordRecord"
import AppText from "@ui/fragments/AppText"
import MasteryTile from "@ui/fragments/MasteryTile"

const TILE_WIDTH = 104
const TILE_HEIGHT = 50
const TILE_FONT_SIZE = 25
const ROW_HEIGHT = TILE_HEIGHT + 12
const LIST_PADDING = 19

interface Props {
  words: WordSummary[]
  onOpen: (wordId: number) => void
}

interface WordRowProps {
  word: WordSummary
  onPress: () => void
}

function WordRow(props: WordRowProps): React.JSX.Element {
  const { word, onPress } = props
  const { text, kana, gloss, isUsuallyKana } = word
  const main = isUsuallyKana ? kana : text
  const other = isUsuallyKana ? text : kana
  const parts = other === main ? [main, gloss] : [main, other, gloss]
  return (
    <Pressable
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={parts.join(", ")}
      onPress={onPress}
    >
      <MasteryTile
        text={main}
        width={TILE_WIDTH}
        height={TILE_HEIGHT}
        fontSize={TILE_FONT_SIZE}
      />
      <View style={styles.details}>
        {other === main ? null : (
          <AppText style={styles.reading} numberOfLines={1}>
            {other}
          </AppText>
        )}
        <AppText style={styles.gloss} numberOfLines={1}>
          {gloss}
        </AppText>
      </View>
    </Pressable>
  )
}

function WordList(props: Props): React.JSX.Element {
  const { words, onOpen } = props
  return (
    <FlatList
      data={words}
      keyExtractor={(word) => String(word.id)}
      contentContainerStyle={styles.list}
      getItemLayout={(_, index) => ({
        length: ROW_HEIGHT,
        offset: LIST_PADDING + ROW_HEIGHT * index,
        index,
      })}
      renderItem={({ item }) => (
        <WordRow word={item} onPress={() => onOpen(item.id)} />
      )}
    />
  )
}

const styles = StyleSheet.create((theme) => ({
  list: {
    paddingTop: LIST_PADDING,
    paddingHorizontal: theme.spacing.screen,
  },
  row: {
    flexDirection: "row",
    height: ROW_HEIGHT,
    gap: 14,
  },
  details: {
    flex: 1,
    height: TILE_HEIGHT,
    justifyContent: "center",
  },
  reading: {
    ...theme.typeface("bold", 16, "body"),
    color: theme.colors.text,
  },
  gloss: {
    ...theme.typeface("medium", 14, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default WordList
