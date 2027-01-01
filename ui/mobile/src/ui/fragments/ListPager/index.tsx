import React from "react"
import { useWindowDimensions, View } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import { MAX_FONT_SCALE } from "@constants/fonts"
import type { ListPlace } from "@db/repo/places"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import type { IconName } from "@ui/fragments/Icon"
import IconButton from "@ui/fragments/IconButton"

const ICON_SIZE = 20
const FONT_SIZE = 15
// Leaves each character slightly more room than it needs. Some screens round the width of
// each one up, and Android then hides the last number.
const ROOM_PER_CHARACTER = FONT_SIZE * 0.52

interface Props {
  place: ListPlace
  /** Opens the neighbor with the given ID. */
  onOpen: (id: number) => void
}

interface PagerButtonProps {
  icon: IconName
  label: string
  /** Names the entry to open. Without one, the button is disabled. */
  targetId?: number
  onOpen: (id: number) => void
}

function PagerButton(props: PagerButtonProps): React.JSX.Element {
  const { icon, label, targetId, onOpen } = props
  const { theme } = useUnistyles()
  const isDisabled = targetId === undefined
  return (
    <IconButton
      icon={icon}
      label={label}
      color={isDisabled ? theme.colors.disabled : theme.colors.primaryDark}
      iconSize={ICON_SIZE}
      isFilled
      isDisabled={isDisabled}
      onPress={() => targetId !== undefined && onOpen(targetId)}
    />
  )
}

function ListPager(props: Props): React.JSX.Element {
  const { place, onOpen } = props
  const { position, total, previousId, nextId } = place
  const { formatMessage } = useIntl()
  const { fontScale } = useWindowDimensions()
  const label = formatMessage(
    { id: messages.pager.position },
    { position, total },
  )
  const minWidth =
    label.length * ROOM_PER_CHARACTER * Math.min(fontScale, MAX_FONT_SCALE)
  return (
    <View style={styles.pager}>
      <PagerButton
        icon="previous"
        label={formatMessage({ id: messages.pager.previous })}
        targetId={previousId}
        onOpen={onOpen}
      />
      <AppText style={[styles.position, { minWidth }]}>{label}</AppText>
      <PagerButton
        icon="next"
        label={formatMessage({ id: messages.pager.next })}
        targetId={nextId}
        onOpen={onOpen}
      />
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  pager: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  position: {
    ...theme.typeface("bold", FONT_SIZE, "body"),
    textAlign: "center",
    color: theme.colors.text,
  },
}))

export default ListPager
