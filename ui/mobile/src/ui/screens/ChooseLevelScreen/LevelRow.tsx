import React from "react"
import { Pressable } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { LevelSystem } from "@constants/levels"
import type { LevelRecord } from "@constants/records/LevelRecord"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import JapaneseText from "@ui/fragments/JapaneseText"

const SCHOOL_SAMPLE_SIZE = 3

interface Props {
  level: LevelRecord
  system: LevelSystem
  isActive: boolean
  onPress: () => void
}

function LevelRow(props: Props): React.JSX.Element {
  const { level, system, isActive, onPress } = props
  const { formatMessage } = useIntl()
  // Leaves room for the longer names of the school years.
  const isSchool = system === LevelSystem.SCHOOL
  styles.useVariants({ isSchool })

  const kanjiCount = formatMessage(
    { id: messages.chooseLevel.kanjiCount },
    { count: level.kanjiCount },
  )
  const sample = isSchool
    ? level.sampleKanji.slice(0, SCHOOL_SAMPLE_SIZE)
    : level.sampleKanji

  return (
    <Pressable
      style={styles.row}
      accessibilityRole="button"
      accessibilityState={{ selected: isActive }}
      accessibilityLabel={`${level.title}, ${kanjiCount}`}
      onPress={onPress}
    >
      <AppText
        style={[styles.name, isActive && styles.activeName]}
        numberOfLines={1}
      >
        {level.name}
      </AppText>
      <JapaneseText style={styles.sample} isFixedSize numberOfLines={1}>
        {sample}
      </JapaneseText>
      <AppText style={styles.count}>{kanjiCount}</AppText>
    </Pressable>
  )
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
    variants: {
      isSchool: {
        false: { height: 95 },
        true: { height: 75 },
      },
    },
  },
  name: {
    color: theme.colors.text,
    variants: {
      isSchool: {
        false: { width: 72, ...theme.typeface("black", 26, "title") },
        true: { width: 104, ...theme.typeface("black", 17, "title") },
      },
    },
  },
  activeName: {
    color: theme.colors.primary,
  },
  sample: {
    flex: 1,
    letterSpacing: 2,
    variants: {
      isSchool: {
        false: theme.typeface("study", 21, "sentence"),
        true: theme.typeface("study", 19, "sentence"),
      },
    },
  },
  count: {
    ...theme.typeface("medium", 14, "body"),
    color: theme.colors.textSecondary,
  },
}))

export default LevelRow
