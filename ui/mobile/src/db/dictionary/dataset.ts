export interface DatasetKanji {
  id: number
  on?: string[]
  kun?: string[]
  stroke_count: number
  level?: { jlpt?: string; grade?: number }
  words?: string[]
  meanings?: Record<string, string[]>
}

export interface DatasetMeaning {
  id: number
  gloss: Record<string, string[]>
  misc?: string[]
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

/** Holds a sentence in Japanese, under ja, and in the other languages. */
export type DatasetExample = Record<string, string>

/** Names the generated_at of the bundled dataset. A new one replaces the old rows. */
export const DATASET_VERSION = "2027-01-01T09:54:03Z"
