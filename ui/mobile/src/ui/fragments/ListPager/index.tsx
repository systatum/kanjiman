import React from "react"
import { View } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import type { ListPlace } from "@db/repo/places"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import type { IconName } from "@ui/fragments/Icon"
import IconButton from "@ui/fragments/IconButton"

const ICON_SIZE = 20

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
  const label = formatMessage(
    { id: messages.pager.position },
    { position, total },
  )
  return (
    <View style={styles.pager}>
      <PagerButton
        icon="previous"
        label={formatMessage({ id: messages.pager.previous })}
        targetId={previousId}
        onOpen={onOpen}
      />
      <AppText style={styles.position}>{label}</AppText>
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
    ...theme.typeface("bold", 15, "body"),
    color: theme.colors.text,
  },
}))

export default ListPager
