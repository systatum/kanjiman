import type { Example } from "./ExampleRecord"
import type { KanjiSummary } from "./KanjiRecord"

/** Represents a word as lists show it, with one reading and its main meaning. */
export interface WordSummary {
  id: number
  text: string
  kana: string
  gloss: string
  /** Tells that Japanese usually writes the word in kana, such as これ for 此れ. */
  isUsuallyKana: boolean
}

/** Represents one meaning of a word with its best example, if it has any. */
export interface WordMeaning {
  id: number
  glosses: string[]
  example?: Example
}

/** Represents one way to read a word, with its spoken variants in kana. */
export interface WordReading {
  id: number
  kana: string[]
  /** Lists the other ways to write the word with this reading. */
  spellings: string[]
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
  /** Names the level of this reading, such as N5. Only core readings have one. */
  level: { jlpt?: string }
}

/** Represents a word that shows how a kanji is used. */
export interface SampleWord {
  readingId: number
  wordId: number
  text: string
  kana: string
  glosses: string[]
}
