import React from "react"
import { StyleSheet } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"

/** Tells that Japanese rarely writes this word with its kanji. */
function UsuallyKana(): React.JSX.Element {
  const { formatMessage } = useIntl()
  return (
    <AppText style={styles.note}>
      {formatMessage({ id: messages.word.usuallyKana })}
    </AppText>
  )
}

const styles = StyleSheet.create((theme) => ({
  note: {
    ...theme.typeface("medium", 14, "body"),
    paddingVertical: 8,
    paddingHorizontal: 16,
    color: theme.colors.textSecondary,
    backgroundColor: theme.colors.background,
  },
}))

export default UsuallyKana
