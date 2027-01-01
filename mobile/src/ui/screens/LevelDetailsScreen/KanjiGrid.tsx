import React from "react"
import { FlatList, useWindowDimensions } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import type { KanjiSummary } from "@constants/records/KanjiRecord"
import MasteryTile from "@ui/fragments/MasteryTile"

const COLUMNS = 6
const GAP = 9
const LIST_PADDING = 16
const TILE_FONT_SIZE = 27

interface Props {
  kanji: KanjiSummary[]
}

function KanjiGrid(props: Props): React.JSX.Element {
  const { kanji } = props
  const { theme } = useUnistyles()
  const { width } = useWindowDimensions()

  const gridWidth = width - 2 * theme.spacing.screen
  const tileSize = (gridWidth - (COLUMNS - 1) * GAP) / COLUMNS
  const rowHeight = tileSize + GAP

  return (
    <FlatList
      data={kanji}
      numColumns={COLUMNS}
      keyExtractor={({ id }) => String(id)}
      contentContainerStyle={styles.list}
      columnWrapperStyle={styles.row}
      getItemLayout={(_, index) => ({
        length: rowHeight,
        offset: LIST_PADDING + rowHeight * index,
        index,
      })}
      renderItem={({ item }) => (
        <MasteryTile
          text={item.literal}
          width={tileSize}
          height={tileSize}
          fontSize={TILE_FONT_SIZE}
        />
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
    gap: GAP,
    marginBottom: GAP,
  },
}))

export default KanjiGrid
