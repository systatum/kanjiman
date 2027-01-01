import { Level, LevelSystem } from "./levels"

export const RegistryKey = {
  ACTIVE_LEVEL: "active_level",
  LEVEL_SYSTEM: "level_system",
  DICTIONARY_VERSION: "dictionary_version",
} as const

export interface RegistryValues {
  active_level: Level
  level_system: LevelSystem
  dictionary_version: string
}

export const DEFAULT_REGISTRY: RegistryValues = {
  active_level: Level.JLPT_N5,
  level_system: LevelSystem.JLPT,
  dictionary_version: "none",
}
