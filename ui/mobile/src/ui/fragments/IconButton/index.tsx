import React from "react"
import { Pressable, type StyleProp, type ViewStyle } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import Icon, { type IconName } from "@ui/fragments/Icon"

interface Props {
  icon: IconName
  /** Tells screen readers what the button does. */
  label: string
  color: string
  onPress: () => void
  iconSize?: number
  strokeWidth?: number
  /** Puts the icon on a pale pink circle. */
  isFilled?: boolean
  isDisabled?: boolean
  style?: StyleProp<ViewStyle>
}

function IconButton(props: Props): React.JSX.Element {
  const { icon, label, color, onPress, iconSize, strokeWidth } = props
  const { isFilled = false, isDisabled = false, style } = props
  styles.useVariants({ isFilled })
  return (
    <Pressable
      style={[styles.button, style]}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      onPress={onPress}
    >
      <Icon
        name={icon}
        color={color}
        size={iconSize}
        strokeWidth={strokeWidth}
      />
    </Pressable>
  )
}

const styles = StyleSheet.create((theme) => ({
  button: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    variants: {
      isFilled: {
        true: { backgroundColor: theme.colors.primaryPale },
      },
    },
  },
}))

export default IconButton
