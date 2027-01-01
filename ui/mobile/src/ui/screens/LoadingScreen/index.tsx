import React from "react"
import { View } from "react-native"
import { SvgXml } from "react-native-svg"
import { StyleSheet } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import appIcon from "./app-icon.svg"

const ICON_SIZE = 128

interface Props {
  /** Goes from 0 to 1. */
  progress: number
}

/** Shows how far the first launch is, while it fills the dictionary. */
function LoadingScreen(props: Props): React.JSX.Element {
  const { progress } = props
  const { formatMessage } = useIntl()
  const percentage = Math.round(progress * 100)
  return (
    <View style={styles.screen}>
      <View style={styles.icon}>
        <SvgXml xml={appIcon} width={ICON_SIZE} height={ICON_SIZE} />
      </View>
      <View
        style={styles.track}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={formatMessage({ id: messages.loading.progress })}
        accessibilityValue={{
          min: 0,
          max: 100,
          now: percentage,
        }}
      >
        <View style={[styles.bar, { width: `${percentage}%` }]} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create((theme, runtime) => ({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.background,
  },
  icon: {
    borderRadius: 28,
    overflow: "hidden",
  },
  track: {
    position: "absolute",
    bottom: runtime.insets.bottom + 48,
    left: theme.spacing.screen * 2,
    right: theme.spacing.screen * 2,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: theme.colors.primaryPale,
  },
  bar: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
}))

export default LoadingScreen
