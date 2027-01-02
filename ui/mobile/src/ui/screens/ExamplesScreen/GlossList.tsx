import React from "react"
import { View } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import AppText from "@ui/fragments/AppText"

/** Lists each translation on its own line, with a number if there are several. */
function GlossList(props: { glosses: string[] }): React.JSX.Element {
  const { glosses } = props
  return (
    <>
      {glosses.map((gloss, index) => (
        <View key={gloss} style={styles.item}>
          {glosses.length > 1 ? (
            <AppText style={styles.text}>{`${index + 1}.`}</AppText>
          ) : null}
          <AppText style={[styles.text, styles.gloss]}>{gloss}</AppText>
        </View>
      ))}
    </>
  )
}

const styles = StyleSheet.create((theme) => ({
  item: {
    flexDirection: "row",
    gap: 6,
  },
  text: {
    ...theme.typeface("medium", 16, "body"),
    color: theme.colors.textSecondary,
  },
  gloss: {
    flex: 1,
  },
}))

export default GlossList
