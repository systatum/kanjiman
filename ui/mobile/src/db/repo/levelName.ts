import {
  LEVEL_NAMES,
  LEVELS_BY_SYSTEM,
  type Level,
  type LevelSystem,
} from "@constants/levels"

/** Names the one of the given levels that belongs to the system, such as N5. */
export function findLevelName(
  rows: { level: Level }[],
  system: LevelSystem,
): string | undefined {
  const found = rows.find(({ level }) =>
    LEVELS_BY_SYSTEM[system].includes(level),
  )
  return found && LEVEL_NAMES[found.level].name
}
