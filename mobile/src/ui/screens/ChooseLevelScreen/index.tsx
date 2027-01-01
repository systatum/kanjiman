import React, { useEffect, useState } from "react"
import { ScrollView } from "react-native"
import { StyleSheet } from "react-native-unistyles"
import { LevelSystem, type Level } from "@constants/levels"
import type { LevelRecord } from "@constants/records/LevelRecord"
import { RegistryKey } from "@constants/registry"
import { repo } from "@db/repo"
import { useIntl } from "@i18n"
import { messages } from "@i18n/message"
import AppText from "@ui/fragments/AppText"
import Screen from "@ui/fragments/Screen"
import Tabs, { type Tab } from "@ui/fragments/Tabs"
import { useQuery } from "@ui/useQuery"
import LevelRow from "./LevelRow"

interface LevelList {
  system: LevelSystem
  levels: LevelRecord[]
}

async function loadLevels(system: LevelSystem): Promise<LevelList> {
  const levels = await repo.levels.findBySystem(system)
  return { system, levels }
}

function ChooseLevelScreen(): React.JSX.Element {
  const { formatMessage } = useIntl()
  const [system, setSystem] = useState<LevelSystem>()
  const [activeLevel, setActiveLevel] = useState<Level>()

  useEffect(() => {
    repo.registry.get(RegistryKey.LEVEL_SYSTEM).then(setSystem)
    repo.registry.get(RegistryKey.ACTIVE_LEVEL).then(setActiveLevel)
  }, [])

  const list = useQuery(
    async () => (system ? loadLevels(system) : undefined),
    [system],
  )

  const changeSystem = (chosen: LevelSystem) => {
    setSystem(chosen)
    repo.registry.set(RegistryKey.LEVEL_SYSTEM, chosen)
  }

  const openLevel = ({ level }: LevelRecord) => {
    setActiveLevel(level)
    repo.registry.set(RegistryKey.ACTIVE_LEVEL, level)
  }

  const tabs: Tab<LevelSystem>[] = [
    {
      key: LevelSystem.JLPT,
      label: formatMessage({ id: messages.chooseLevel.jlpt }),
    },
    {
      key: LevelSystem.SCHOOL,
      label: formatMessage({ id: messages.chooseLevel.school }),
    },
  ]

  const header = (
    <>
      <AppText style={styles.title} accessibilityRole="header">
        {formatMessage({ id: messages.chooseLevel.title })}
      </AppText>
      {system ? (
        <Tabs tabs={tabs} activeKey={system} onChange={changeSystem} />
      ) : null}
    </>
  )

  return (
    <Screen header={header} hasTabBar>
      <ScrollView contentContainerStyle={styles.list}>
        {list?.levels.map((record) => (
          <LevelRow
            key={record.level}
            level={record}
            system={list.system}
            isActive={record.level === activeLevel}
            onPress={() => openLevel(record)}
          />
        ))}
      </ScrollView>
    </Screen>
  )
}

const styles = StyleSheet.create((theme) => ({
  title: {
    ...theme.typeface("black", 30, "title"),
    paddingTop: 22,
    paddingBottom: 11,
    paddingHorizontal: theme.spacing.screen,
    color: theme.colors.text,
  },
  list: {
    paddingVertical: 16,
    paddingHorizontal: theme.spacing.screen,
  },
}))

export default ChooseLevelScreen
