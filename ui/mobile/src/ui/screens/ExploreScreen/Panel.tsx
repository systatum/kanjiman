import React, { type PropsWithChildren } from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"

/** Shows one of the details that the icons beside the kanji open. */
function Panel(props: PropsWithChildren<{ title: string }>): React.JSX.Element {
  const { title, children } = props
  return (
    <View style={styles.panel}>
      <AppText style={styles.title} accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  panel: {
    gap: 12,
    marginTop: 6,
    padding: 16,
    borderRadius: 16,
    backgroundColor: theme.colors.primaryPale,
  },
  title: {
    ...theme.typeface("black", 17, "title"),
    marginBottom: 4,
    color: theme.colors.text,
  },
}))

export default Panel
