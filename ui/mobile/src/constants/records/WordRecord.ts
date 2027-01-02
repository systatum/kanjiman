import type { Level } from "../levels"
import type { Example } from "./ExampleRecord"
import type { KanjiSummary } from "./KanjiRecord"

/** Represents a word as the list of a level shows it. */
export interface WordSummary {
  id: number
  text: string
  /** Lists the ways to read the word that belong to this level. */
  kana: string[]
  /** Holds the main meaning of the first reading. */
  gloss: string
}

/** Represents one meaning of a word or of grammar with its best example, if any. */
export interface WordMeaning {
  id: number
  glosses: string[]
  /** Tells how to use grammar. Words have none. */
  note?: string
  example?: Example
}

/** Represents one way to read a word, with its spoken variants in kana. */
export interface WordReading {
  id: number
  kana: string[]
  /** Lists the other ways to write the word with this reading. */
  spellings: string[]
  /** Names the level of this reading, such as N5. Only core readings have one. */
  level: { jlpt?: string }
  /** Lists its levels in all systems. */
  levels: Level[]
  isUsuallyKana: boolean
  meanings: WordMeaning[]
}

/** Represents a word with everything that its own screen shows. */
export interface WordDetails {
  id: number
  text: string
  /** Lists the kanji of the word that have an entry of their own. */
  kanji: KanjiSummary[]
  readings: WordReading[]
}

/** Represents a reading as lists show it, together with its word. */
export interface ListedReading extends WordReading {
  wordId: number
  word: string
}

/** Represents a word that shows how a kanji is used. */
export interface SampleWord {
  readingId: number
  wordId: number
  text: string
  kana: string
  glosses: string[]
}
