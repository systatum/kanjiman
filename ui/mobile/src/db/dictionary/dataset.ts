import type { SentencePiece } from "@constants/records/ExampleRecord"

export interface DatasetKanji {
  id: number
  on?: string[]
  kun?: string[]
  stroke_count: number
  level?: { jlpt?: string; grade?: number }
  words?: string[]
  meanings?: Record<string, string[]>
  /** Lists one SVG path for each stroke. */
  strokes?: string[]
  /** Lists parts and the parts inside them, sometimes with the kanji itself. */
  parts?: string[]
  /** Names the part that gives the sound, and all kanji with that part. */
  phonetic?: { component: string; reading: string; family: string[] }
}

export interface DatasetMeaning {
  id: number
  gloss: Record<string, string[]>
  misc?: string[]
  /** Explains the use, such as after the -masu stem. */
  info?: string[]
  examples?: number[]
}

export interface DatasetReading {
  jmdict_id: string
  spellings: string[]
  kana: { text: string }[]
  /** Splits the word into parts: t is the text, r its reading unless it is kana. */
  furigana?: { t: string; r?: string }[]
  meanings: DatasetMeaning[]
  common: boolean
  level: { jlpt: string }
}

export interface DatasetWord {
  id: number
  readings: DatasetReading[]
}

/** Describes what attaches to other words. Its key is the pattern, such as 〜なら. */
export interface DatasetGrammar {
  id: number
  forms: string[]
  meanings: DatasetMeaning[]
  level: { jlpt: string }
}

/** Holds a sentence in Japanese with its translations. */
export interface DatasetExample {
  /** Splits the sentence into parts, each with its reading unless it needs none. */
  ja: SentencePiece[]
  /** Holds one translation for each language, such as en. */
  translation: Record<string, string>
}

/** Names the generated_at of the bundled dataset. */
export const DATASET_VERSION = "2027-01-02T07:54:09Z"

// Increase this when the app turns the same dataset into other rows than before.
const ROWS_VERSION = 3

/** Names the rows that this version of the app needs. Others are replaced. */
export const DICTIONARY_VERSION = `${DATASET_VERSION}/${ROWS_VERSION}`
