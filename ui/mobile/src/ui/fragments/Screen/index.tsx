import React from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import TabBar from "@ui/fragments/TabBar"

interface Props {
  /** Stays in place while the content scrolls below it. */
  header: React.ReactNode
  children: React.ReactNode
  hasTabBar?: boolean
}

function Screen(props: Props): React.JSX.Element {
  const { header, children, hasTabBar = false } = props
  return (
    <View style={styles.screen}>
      {header}
      <View style={styles.content}>{children}</View>
      {hasTabBar ? <TabBar /> : null}
    </View>
  )
}

const styles = StyleSheet.create((theme, rt) => ({
  screen: {
    flex: 1,
    paddingTop: rt.insets.top,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
  },
}))

export default Screen
