import React, { useState } from "react"
import { Pressable, useWindowDimensions, View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { repo } from "@db/repo"
import type { KanjiPart } from "@constants/records/KanjiRecord"
import type { SampleWord } from "@constants/records/WordRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"
import MasteryTile from "@ui/fragments/MasteryTile"
import { useQuery } from "@ui/useQuery"
import Panel from "./Panel"

const KANJI_COUNT = 3
const TILE_GAP = 8
const TILE_HEIGHT = 82
const TILE_FONT_SIZE = 34
// Adds up the space beside the panel and the space inside it, on both sides.
const SPACE_AROUND_TILES = 72
const MEANINGS_OF_PART = 2

interface Props {
  kanjiId: number
  parts: KanjiPart[]
  onOpenKanji: (kanjiId: number) => void
  onOpenWord: (wordId: number) => void
}

/** Loads what belongs to a part: the parts inside it, and the kanji and words with it. */
async function loadPart(part: KanjiPart, explored: number) {
  const { literal, kanjiId } = part
  const [nested, kanji] = await Promise.all([
    kanjiId ? repo.kanji.findParts(kanjiId) : [],
    repo.kanji.findByPart(literal, {
      without: explored,
      limit: KANJI_COUNT,
    }),
  ])
  return {
    part,
    nested: nested.filter((entry) => entry.literal !== literal),
    kanji,
    words: await repo.words.findMadeWith(kanji.map(({ id }) => id)),
  }
}

interface PartRowProps {
  parts: KanjiPart[]
  selected?: KanjiPart
  onSelect: (part: KanjiPart) => void
}

function PartTile(
  props: Pick<PartRowProps, "onSelect"> & {
    part: KanjiPart
    isSelected: boolean
  },
): React.JSX.Element {
  const { part, isSelected, onSelect } = props
  styles.useVariants({ isSelected })
  return (
    <Pressable
      style={styles.part}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      // A shape that is no kanji has nothing more to show.
      disabled={part.kanjiId === undefined}
      onPress={() => onSelect(part)}
    >
      <JapaneseText style={styles.partText} isFixedSize>
        {part.literal}
      </JapaneseText>
    </Pressable>
  )
}

function PartRow(props: PartRowProps): React.JSX.Element {
  const { parts, selected, onSelect } = props
  const { formatMessage } = useIntl()
  return (
    <View style={styles.parts}>
      {parts.map((part) => (
        <PartTile
          key={part.literal}
          part={part}
          isSelected={part.literal === selected?.literal}
          onSelect={onSelect}
        />
      ))}
      {selected && selected.meanings.length > 0 ? (
        <AppText style={[styles.label, styles.meanings]}>
          {formatMessage(
            { id: messages.explore.partMeanings },
            {
              part: selected.literal,
              meanings: selected.meanings.slice(0, MEANINGS_OF_PART).join(", "),
            },
          )}
        </AppText>
      ) : null}
    </View>
  )
}

function WordRow(props: {
  word: SampleWord
  onOpen: (wordId: number) => void
}): React.JSX.Element {
  const { word, onOpen } = props
  const { wordId, text, kana, glosses } = word
  return (
    <Pressable
      style={styles.word}
      accessibilityRole="button"
      onPress={() => onOpen(wordId)}
    >
      <JapaneseText style={styles.wordText}>{text}</JapaneseText>
      <View style={styles.wordDetails}>
        <AppText style={styles.label} accessibilityLanguage="ja">
          {kana}
        </AppText>
        <AppText style={styles.gloss} numberOfLines={1}>
          {glosses.join(", ")}
        </AppText>
      </View>
    </Pressable>
  )
}

function PartsPanel(props: Props): React.JSX.Element {
  const { kanjiId, parts, onOpenKanji, onOpenWord } = props
  const { formatMessage } = useIntl()
  const { width } = useWindowDimensions()
  const first = parts.find((part) => part.kanjiId !== undefined)
  // Holds the selected part, then the selected one inside it, and so on.
  const [path, setPath] = useState(first ? [first] : [])

  const levels = useQuery(
    () => Promise.all(path.map((part) => loadPart(part, kanjiId))),
    [path, kanjiId],
  )
  const last = levels?.at(-1)
  const rows = [parts, ...(levels ?? []).map(({ nested }) => nested)]
  const gaps = TILE_GAP * (KANJI_COUNT - 1)
  const tileWidth = (width - SPACE_AROUND_TILES - gaps) / KANJI_COUNT

  return (
    <Panel title={formatMessage({ id: messages.explore.parts })}>
      {rows.map((row, depth) =>
        row.length > 0 ? (
          <PartRow
            key={depth}
            parts={row}
            selected={path[depth]}
            onSelect={(part) => setPath([...path.slice(0, depth), part])}
          />
        ) : null,
      )}
      {last && last.kanji.length > 0 ? (
        <>
          <AppText style={styles.label}>
            {formatMessage(
              { id: messages.explore.kanjiWith },
              { part: last.part.literal },
            )}
          </AppText>
          <View style={styles.tiles}>
            {last.kanji.map(({ id, literal, meaning }) => (
              <MasteryTile
                key={id}
                text={literal}
                caption={meaning}
                width={tileWidth}
                height={TILE_HEIGHT}
                fontSize={TILE_FONT_SIZE}
                onPress={() => onOpenKanji(id)}
              />
            ))}
          </View>
        </>
      ) : null}
      {last && last.words.length > 0 ? (
        <>
          <AppText style={styles.label}>
            {formatMessage({ id: messages.explore.wordsWithThem })}
          </AppText>
          <View>
            {last.words.map((word) => (
              <WordRow key={word.readingId} word={word} onOpen={onOpenWord} />
            ))}
          </View>
        </>
      ) : null}
    </Panel>
  )
}

const styles = StyleSheet.create((theme) => ({
  parts: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
  part: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    variants: {
      isSelected: {
        true: { backgroundColor: theme.colors.primary },
        false: { backgroundColor: theme.colors.background },
      },
    },
  },
  partText: {
    ...theme.typeface("study", 34, "title"),
    variants: {
      isSelected: {
        true: { color: theme.colors.onPrimary },
        false: { color: theme.colors.primaryDark },
      },
    },
  },
  label: {
    ...theme.typeface("bold", 15, "body"),
    color: theme.colors.text,
  },
  meanings: {
    flexShrink: 1,
  },
  tiles: {
    flexDirection: "row",
    gap: TILE_GAP,
  },
  word: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 58,
  },
  wordText: {
    ...theme.typeface("study", 24, "title"),
    minWidth: 78,
  },
  wordDetails: {
    flex: 1,
  },
  gloss: {
    ...theme.typeface("medium", 14, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default PartsPanel
