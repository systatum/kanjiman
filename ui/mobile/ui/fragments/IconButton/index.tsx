import React from "react"
import { Pressable } from "react-native"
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
}

function IconButton(props: Props): React.JSX.Element {
  const { icon, label, color, onPress, iconSize, strokeWidth } = props
  return (
    <Pressable
      style={styles.button}
      accessibilityRole="button"
      accessibilityLabel={label}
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

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
})

export default IconButton
