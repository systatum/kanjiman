import React from "react"
import { Pressable } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"

function ShowMore(props: { onPress: () => void }): React.JSX.Element {
  const { onPress } = props
  const { formatMessage } = useIntl()
  return (
    <Pressable
      style={styles.button}
      accessibilityRole="button"
      onPress={onPress}
    >
      <AppText style={styles.text}>
        {formatMessage({ id: messages.explore.showMore })}
      </AppText>
    </Pressable>
  )
}

const styles = StyleSheet.create((theme) => ({
  button: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  text: {
    ...theme.typeface("bold", 16, "body"),
    color: theme.colors.primaryDark,
  },
}))

export default ShowMore
