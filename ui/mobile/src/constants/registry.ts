import { DictionaryStage, type DictionaryState } from "./dictionary"
import { Level, LevelSystem } from "./levels"

/** Names the entries of the registry, which keeps what the app has to remember. */
export const RegistryKey = {
  ACTIVE_LEVEL: "active_level",
  LEVEL_SYSTEM: "level_system",
  DICT_STAGE: "dict_stage",
} as const

export interface RegistryValues {
  [RegistryKey.ACTIVE_LEVEL]: Level
  [RegistryKey.LEVEL_SYSTEM]: LevelSystem
  [RegistryKey.DICT_STAGE]: DictionaryState
}

export const DEFAULT_REGISTRY: RegistryValues = {
  [RegistryKey.ACTIVE_LEVEL]: Level.JLPT_N5,
  [RegistryKey.LEVEL_SYSTEM]: LevelSystem.JLPT,
  [RegistryKey.DICT_STAGE]: { stage: DictionaryStage.EMPTY, version: "" },
}
