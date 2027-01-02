/** Holds a part of a sentence, with its reading in hiragana unless it needs none. */
export type SentencePiece = [text: string] | [text: string, kana: string]

/** Represents a Japanese sentence with its translation. */
export interface Example {
  id: number
  /** Holds the sentence in parts, so that each reading can stand above its kanji. */
  furigana: SentencePiece[]
  translation: string
}

/** Represents one meaning of a word or of grammar with all of its examples. */
export interface MeaningExamples {
  /** Holds the pattern if it is grammar, such as 〜割に. */
  word: string
  isGrammar: boolean
  kana: string[]
  spellings: string[]
  glosses: string[]
  examples: Example[]
}
