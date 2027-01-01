import type { Level } from "../levels"

/** Represents one level, with the numbers and samples that the list of levels shows. */
export interface LevelRecord {
  level: Level
  /** Names the level inside its system, such as N5. */
  name: string
  /** Names the level on its own, such as JLPT N5. */
  title: string
  kanjiCount: number
  /** Holds the most common kanji of the level, such as 人一大日出. */
  sampleKanji: string
}
