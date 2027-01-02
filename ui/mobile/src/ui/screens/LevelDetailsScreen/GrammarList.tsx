import React from "react"
import { FlatList, Pressable } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import type { GrammarSummary } from "@constants/records/GrammarRecord"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"

interface Props {
  grammar: GrammarSummary[]
  onOpen: (grammarId: number) => void
}

interface GrammarRowProps {
  entry: GrammarSummary
  onPress: () => void
}

function GrammarRow(props: GrammarRowProps): React.JSX.Element {
  const { entry, onPress } = props
  const { pattern, gloss, note } = entry
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${pattern}, ${gloss}`}
      onPress={onPress}
    >
      <JapaneseText style={styles.pattern}>{pattern}</JapaneseText>
      <AppText style={styles.gloss}>{gloss}</AppText>
      {note ? (
        <AppText style={styles.note} numberOfLines={2}>
          {note}
        </AppText>
      ) : null}
    </Pressable>
  )
}

/** Lists patterns with their meaning and use. The rows grow with their texts. */
function GrammarList(props: Props): React.JSX.Element {
  const { grammar, onOpen } = props
  return (
    <FlatList
      data={grammar}
      keyExtractor={({ id }) => String(id)}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => (
        <GrammarRow entry={item} onPress={() => onOpen(item.id)} />
      )}
    />
  )
}

const styles = StyleSheet.create((theme) => ({
  list: {
    paddingHorizontal: theme.spacing.screen,
  },
  row: {
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  pressed: {
    backgroundColor: theme.colors.primaryPale,
  },
  pattern: {
    ...theme.typeface("study", 24, "title"),
    color: theme.colors.primary,
  },
  gloss: {
    ...theme.typeface("bold", 16, "body"),
    color: theme.colors.text,
  },
  note: {
    ...theme.typeface("medium", 14, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default GrammarList
