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
  title: string
}

function ScreenHeader(props: Props): React.JSX.Element {
  const { title } = props
  const { formatMessage } = useIntl()
  const { theme } = useUnistyles()
  const navigation = useNavigation()
  return (
    <View style={styles.header}>
      <IconButton
        icon="previous"
        label={formatMessage({ id: messages.header.back })}
        color={theme.colors.text}
        strokeWidth={BACK_STROKE_WIDTH}
        onPress={navigation.goBack}
      />
      <AppText
        style={styles.title}
        accessibilityRole="header"
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {title}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: "row",
    alignItems: "center",
    height: 72,
    gap: 4,
    paddingTop: 8,
    // Lets the arrow line up with the content, since its button is wider.
    paddingLeft: theme.spacing.screen - 10,
    paddingRight: theme.spacing.screen,
  },
  title: {
    ...theme.typeface("black", 21, "body"),
    flex: 1,
    color: theme.colors.text,
  },
}))

export default ScreenHeader
