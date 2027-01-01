/** Represents a kanji as grids show it. */
export interface KanjiSummary {
  id: number
  literal: string
}

/** Represents a kanji with what the top of its own screen shows. */
export interface KanjiDetails {
  id: number
  literal: string
  meanings: string[]
  /** Names its levels, such as N5 and Year 1. Some kanji have only one of them. */
  level: {
    jlpt?: string
    school?: string
  }
}

/** Represents the words in which a kanji has the same reading. */
export interface WordGroup {
  /** Holds the reading in kana, or nothing for words that are read as a whole. */
  sound?: string
  words: { readingId: number; word: string }[]
}
