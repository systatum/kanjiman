import React from "react"
import { View } from "react-native"
import { useNavigation } from "@react-navigation/native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import IconButton from "@ui/fragments/IconButton"

const BACK_STROKE_WIDTH = 2

interface Props {
  /** Takes plain text, or an element for a title that moves. */
  title: React.ReactNode
  /** Shows buttons on the right. */
  actions?: React.ReactNode
}

function ScreenHeader(props: Props): React.JSX.Element {
  const { title, actions } = props
  const { formatMessage } = useIntl()
  const { theme } = useUnistyles()
  const navigation = useNavigation()
  styles.useVariants({ hasActions: actions !== undefined })
  return (
    <View style={styles.header}>
      <IconButton
        icon="previous"
        label={formatMessage({ id: messages.header.back })}
        color={theme.colors.text}
        strokeWidth={BACK_STROKE_WIDTH}
        onPress={navigation.goBack}
      />
      {typeof title === "string" ? (
        <AppText
          style={styles.title}
          accessibilityRole="header"
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {title}
        </AppText>
      ) : (
        title
      )}
      {actions}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingTop: 8,
    // Lets the arrow line up with the content, since its button is wider.
    paddingLeft: theme.spacing.screen - 10,
    paddingRight: theme.spacing.screen,
    variants: {
      hasActions: {
        true: { height: 76 },
        false: { height: 72 },
      },
    },
  },
  title: {
    ...theme.typeface("black", 21, "body"),
    flex: 1,
    color: theme.colors.text,
  },
}))

export default ScreenHeader
