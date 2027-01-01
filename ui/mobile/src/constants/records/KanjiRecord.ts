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

/** Represents a shape inside a kanji. */
export interface KanjiPart {
  literal: string
  /** Identifies the part as a kanji. Shapes such as 龶 have no entry. */
  kanjiId?: number
  meanings: string[]
}

/** Represents a kanji as small tiles show it, with its main meaning. */
export interface KanjiWithMeaning extends KanjiSummary {
  meaning?: string
}

/** Represents the kanji that share a part, and often its sound. */
export interface SoundFamily {
  component: string
  /** Holds the shared sound in katakana, such as セイ. */
  sound: string
  /** Lists the other kanji of the family. */
  members: KanjiSummary[]
}
