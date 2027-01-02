/** Represents a Japanese sentence with its translation. */
export interface Example {
  id: number
  text: string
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
