import React from "react"
import { Pressable, View } from "react-native"
import { StyleSheet, useUnistyles } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"
import Icon from "@ui/fragments/Icon"

const ARROW_SIZE = 20

interface Props {
  title: string
  /** Hints at the content, such as the first meanings. */
  summary: string
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
}

function Accordion(props: Props): React.JSX.Element {
  const { title, summary, isOpen, onToggle, children } = props
  const { theme } = useUnistyles()
  styles.useVariants({ isOpen })
  return (
    <View style={styles.accordion}>
      <Pressable
        style={styles.header}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={`${title}, ${summary}`}
        onPress={onToggle}
      >
        <AppText style={styles.title}>{title}</AppText>
        <AppText style={styles.summary} numberOfLines={1}>
          {summary}
        </AppText>
        <View style={styles.arrow}>
          <Icon
            name="expand"
            size={ARROW_SIZE}
            color={isOpen ? theme.colors.onPrimary : theme.colors.text}
          />
        </View>
      </Pressable>
      {isOpen ? <View style={styles.content}>{children}</View> : null}
    </View>
  )
}

const styles = StyleSheet.create((theme) => ({
  accordion: {
    overflow: "hidden",
    borderRadius: 16,
    backgroundColor: theme.colors.primaryPale,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    paddingHorizontal: 16,
    gap: 14,
    variants: {
      isOpen: {
        true: { backgroundColor: theme.colors.primary },
      },
    },
  },
  title: {
    ...theme.typeface("black", 21, "body"),
    minWidth: 62,
    variants: {
      isOpen: {
        true: { color: theme.colors.onPrimary },
        false: { color: theme.colors.text },
      },
    },
  },
  summary: {
    ...theme.typeface("medium", 15, "body"),
    flex: 1,
    variants: {
      isOpen: {
        true: { color: theme.colors.onPrimary },
        false: { color: theme.colors.text },
      },
    },
  },
  arrow: {
    variants: {
      isOpen: {
        true: { transform: [{ rotate: "180deg" }] },
      },
    },
  },
  // Lets one point of the background show around the content, as its border.
  content: {
    overflow: "hidden",
    marginHorizontal: 1,
    marginBottom: 1,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
  },
}))

export default Accordion
