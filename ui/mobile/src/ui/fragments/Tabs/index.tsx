import React from "react"
import { Pressable, View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"

export interface Tab<Key extends number> {
  key: Key
  label: string
}

interface Props<Key extends number> {
  tabs: Tab<Key>[]
  activeKey: Key
  onChange: (key: Key) => void
}

function Tabs<Key extends number>(props: Props<Key>): React.JSX.Element {
  const { tabs, activeKey, onChange } = props
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {tabs.map(({ key, label }) => {
        const isActive = key === activeKey
        return (
          <Pressable
            key={key}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={label}
            onPress={() => onChange(key)}
          >
            <AppText style={[styles.label, isActive && styles.activeLabel]}>
              {label}
            </AppText>
            {isActive ? <View style={styles.activeLine} /> : null}
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    flexDirection: "row",
    height: 47,
    marginHorizontal: theme.spacing.screen,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.divider,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    backgroundColor: theme.colors.primaryPale,
  },
  label: {
    ...theme.typeface("black", 17, "body"),
    color: theme.colors.textSecondary,
  },
  activeLabel: {
    color: theme.colors.primaryDark,
  },
  activeLine: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: theme.colors.primary,
  },
}))

export default Tabs
