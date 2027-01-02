import React, { useEffect, useState } from "react"
import { Pressable, View } from "react-native"
import Animated, { FadeInDown } from "react-native-reanimated"
import { StyleSheet } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import FallingKanji from "./FallingKanji"
import Intro from "./Intro"
import ProgressBar from "./ProgressBar"

interface Props {
  /** Goes from 0 to 1 while the app fills the dictionary. */
  progress: number
  isReady: boolean
  /** Leave it out for a learner who has started before, who only waits here. */
  onStart?: () => void
}

/** Greets a new learner while the app fills the dictionary. */
function WelcomeScreen(props: Props): React.JSX.Element {
  const { progress, isReady, onStart } = props
  const { formatMessage } = useIntl()
  const [isIntroOver, setIsIntroOver] = useState(false)
  // Remembers a tap that came before the dictionary was ready.
  const [wantsToStart, setWantsToStart] = useState(false)

  useEffect(() => {
    if (wantsToStart && isReady) {
      onStart?.()
    }
  }, [wantsToStart, isReady, onStart])

  const isWaiting = !onStart || wantsToStart
  return (
    <View style={styles.screen}>
      <FallingKanji />
      <Intro
        name={formatMessage({ id: messages.welcome.name })}
        onEnd={() => setIsIntroOver(true)}
      />
      <View style={styles.footer}>
        {isWaiting ? <ProgressBar progress={progress} /> : null}
        {!isWaiting && isIntroOver ? (
          <Animated.View entering={FadeInDown}>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                pressed && styles.pressedButton,
              ]}
              accessibilityRole="button"
              onPress={() => setWantsToStart(true)}
            >
              <AppText style={styles.buttonLabel}>
                {formatMessage({ id: messages.welcome.start })}
              </AppText>
            </Pressable>
          </Animated.View>
        ) : null}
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
  footer: {
    position: "absolute",
    bottom: runtime.insets.bottom + 40,
    left: theme.spacing.screen * 2,
    right: theme.spacing.screen * 2,
    justifyContent: "center",
    height: 56,
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    height: 56,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
  },
  pressedButton: {
    backgroundColor: theme.colors.primaryDark,
  },
  buttonLabel: {
    ...theme.typeface("black", 18, "body"),
    color: theme.colors.onPrimary,
  },
}))

export default WelcomeScreen
