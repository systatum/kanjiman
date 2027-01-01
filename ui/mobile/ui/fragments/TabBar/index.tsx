import React from "react"
import { Pressable, View } from "react-native"
import { useNavigation } from "@react-navigation/native"
import type { NativeStackNavigationProp } from "@react-navigation/native-stack"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import Icon from "@ui/fragments/Icon"
import type { RootStackParamList } from "@ui/navigator"

/** Shows the bottom bar. Home, Search and Saved join it once their screens exist. */
function TabBar(): React.JSX.Element {
  const { formatMessage } = useIntl()
  const { theme } = useUnistyles()
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const label = formatMessage({ id: messages.tabBar.levels })
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      <Pressable
        style={styles.tab}
        accessibilityRole="tab"
        accessibilityState={{ selected: true }}
        accessibilityLabel={label}
        onPress={() => navigation.popTo("ChooseLevel")}
      >
        <Icon name="levels" color={theme.colors.primary} />
        <AppText style={styles.label}>{label}</AppText>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create((theme, rt) => ({
  bar: {
    flexDirection: "row",
    paddingBottom: rt.insets.bottom,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
    backgroundColor: theme.colors.background,
  },
  tab: {
    flex: 1,
    height: 72,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  label: {
    ...theme.typeface("bold", 13, "body"),
    color: theme.colors.primary,
  },
}))

export default TabBar
