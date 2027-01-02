import React from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"

interface Props {
  /** Goes from 0 to 1. */
  progress: number
}

function ProgressBar(props: Props): React.JSX.Element {
  const { progress } = props
  const { formatMessage } = useIntl()
  const percentage = Math.round(progress * 100)
  return (
    <View
      style={styles.track}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={formatMessage({ id: messages.welcome.progress })}
      accessibilityValue={{
        min: 0,
        max: 100,
        now: percentage,
      }}
    >
      <View style={[styles.bar, { width: `${percentage}%` }]} />
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  track: {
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

export default ProgressBar
