import React from "react"
import { Pressable, View } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import Icon, { type IconName } from "@ui/fragments/Icon"

const ICON_SIZE = 26

export const PanelName = {
  PARTS: "parts",
  STROKE_ORDER: "strokeOrder",
  SOUND_FAMILY: "soundFamily",
} as const

export type PanelName = (typeof PanelName)[keyof typeof PanelName]

interface PanelButtonProps {
  icon: IconName
  label: string
  isOpen: boolean
  onPress: () => void
}

function PanelButton(props: PanelButtonProps): React.JSX.Element {
  const { icon, label, isOpen, onPress } = props
  const { theme } = useUnistyles()
  const { onPrimary, primaryDark } = theme.colors
  styles.useVariants({ isOpen })
  return (
    <Pressable
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ expanded: isOpen }}
      onPress={onPress}
    >
      <Icon
        name={icon}
        color={isOpen ? onPrimary : primaryDark}
        size={ICON_SIZE}
      />
    </Pressable>
  )
}

interface Props {
  /** Lists the panels that the kanji has something to show in. */
  names: PanelName[]
  openName?: PanelName
  onChange: (name?: PanelName) => void
}

/** Opens one panel at a time. A second tap closes it. */
function PanelButtons(props: Props): React.JSX.Element {
  const { names, openName, onChange } = props
  const { formatMessage } = useIntl()
  return (
    <View style={styles.buttons}>
      {names.map((name) => {
        const isOpen = name === openName
        return (
          <PanelButton
            key={name}
            icon={name}
            label={formatMessage({ id: messages.explore[name] })}
            isOpen={isOpen}
            onPress={() => onChange(isOpen ? undefined : name)}
          />
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  buttons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 13,
  },
  button: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    variants: {
      isOpen: {
        true: { backgroundColor: theme.colors.primary },
        false: { backgroundColor: theme.colors.primaryPale },
      },
    },
  },
}))

export default PanelButtons
