import React from "react"
import { Pressable, View } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import Icon, { type IconName } from "@ui/fragments/Icon"

const ICON_SIZE = 26

export const PanelKind = {
  PARTS: 0,
  STROKE_ORDER: 1,
  SOUND_FAMILY: 2,
} as const

export type PanelKind = (typeof PanelKind)[keyof typeof PanelKind]

const ICONS: Record<PanelKind, IconName> = {
  [PanelKind.PARTS]: "parts",
  [PanelKind.STROKE_ORDER]: "strokeOrder",
  [PanelKind.SOUND_FAMILY]: "soundFamily",
}

const LABELS: Record<PanelKind, string> = {
  [PanelKind.PARTS]: messages.explore.parts,
  [PanelKind.STROKE_ORDER]: messages.explore.strokeOrder,
  [PanelKind.SOUND_FAMILY]: messages.explore.soundFamily,
}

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
  panels: PanelKind[]
  openPanel?: PanelKind
  onChange: (panel?: PanelKind) => void
}

/** Opens one panel at a time. A second tap closes it. */
function PanelButtons(props: Props): React.JSX.Element {
  const { panels, openPanel, onChange } = props
  const { formatMessage } = useIntl()
  return (
    <View style={styles.buttons}>
      {panels.map((panel) => {
        const isOpen = panel === openPanel
        return (
          <PanelButton
            key={panel}
            icon={ICONS[panel]}
            label={formatMessage({ id: LABELS[panel] })}
            isOpen={isOpen}
            onPress={() => onChange(isOpen ? undefined : panel)}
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
