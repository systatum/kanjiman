import React from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"

function StartupFailure(): React.JSX.Element {
  const { formatMessage } = useIntl()
  return (
    <View style={styles.screen}>
      <AppText style={styles.message}>
        {formatMessage({ id: messages.err.startup })}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    justifyContent: "center",
    padding: theme.spacing.screen,
    backgroundColor: theme.colors.background,
  },
  message: {
    ...theme.typeface("medium", 17, "body"),
    color: theme.colors.text,
    textAlign: "center",
  },
}))

export default StartupFailure
