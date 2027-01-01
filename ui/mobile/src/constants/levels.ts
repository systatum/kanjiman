/** Names the systems of levels. */
export const LevelSystem = {
  JLPT: "jlpt",
  SCHOOL: "school",
} as const

export type LevelSystem = (typeof LevelSystem)[keyof typeof LevelSystem]

/**
 * Names the levels of all systems, the easiest first. The database keeps these numbers,
 * so never give one to another.
 */
export const Level = {
  JLPT_N5: 0,
  JLPT_N4: 1,
  JLPT_N3: 2,
  JLPT_N2: 3,
  JLPT_N1: 4,
  SCHOOL_1: 5,
  SCHOOL_2: 6,
  SCHOOL_3: 7,
  SCHOOL_4: 8,
  SCHOOL_5: 9,
  SCHOOL_6: 10,
  /** Covers three years, since KANJIDIC does not tell in which one a kanji is taught. */
  SCHOOL_7_TO_9: 11,
} as const

export type Level = (typeof Level)[keyof typeof Level]

interface LevelNames {
  /** Names the level inside its system, such as N5. */
  name: string
  /** Names the level on its own, such as JLPT N5. */
  title: string
}

export const LEVEL_NAMES: Record<Level, LevelNames> = {
  [Level.JLPT_N5]: { name: "N5", title: "JLPT N5" },
  [Level.JLPT_N4]: { name: "N4", title: "JLPT N4" },
  [Level.JLPT_N3]: { name: "N3", title: "JLPT N3" },
  [Level.JLPT_N2]: { name: "N2", title: "JLPT N2" },
  [Level.JLPT_N1]: { name: "N1", title: "JLPT N1" },
  [Level.SCHOOL_1]: { name: "Year 1", title: "School Year 1" },
  [Level.SCHOOL_2]: { name: "Year 2", title: "School Year 2" },
  [Level.SCHOOL_3]: { name: "Year 3", title: "School Year 3" },
  [Level.SCHOOL_4]: { name: "Year 4", title: "School Year 4" },
  [Level.SCHOOL_5]: { name: "Year 5", title: "School Year 5" },
  [Level.SCHOOL_6]: { name: "Year 6", title: "School Year 6" },
  [Level.SCHOOL_7_TO_9]: {
    name: "Year 7 to 9",
    title: "Junior high, Year 7 to 9",
  },
}

/** Lists the levels of each system, from the easiest to the hardest. */
export const LEVELS_BY_SYSTEM: Record<LevelSystem, readonly Level[]> = {
  [LevelSystem.JLPT]: [
    Level.JLPT_N5,
    Level.JLPT_N4,
    Level.JLPT_N3,
    Level.JLPT_N2,
    Level.JLPT_N1,
  ],
  [LevelSystem.SCHOOL]: [
    Level.SCHOOL_1,
    Level.SCHOOL_2,
    Level.SCHOOL_3,
    Level.SCHOOL_4,
    Level.SCHOOL_5,
    Level.SCHOOL_6,
    Level.SCHOOL_7_TO_9,
  ],
}
