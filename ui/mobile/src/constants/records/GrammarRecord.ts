import type { WordMeaning } from "./WordRecord"

/** Represents grammar as the list of a level shows it. */
export interface GrammarSummary {
  id: number
  /** Shows where the other word goes, such as 〜なら. */
  pattern: string
  /** Holds the main meaning. */
  gloss: string
  /** Tells how to use it, if the dictionary says so. */
  note?: string
}

/** Represents grammar with everything that its own screen shows. */
export interface GrammarDetails {
  id: number
  pattern: string
  /** Tells how to read a pattern with kanji, such as わりに for 〜割に. */
  kana?: string
  /** Lists the ways to write it, so that an example can mark it. */
  forms: string[]
  meanings: WordMeaning[]
}
