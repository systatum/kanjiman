/** Represents a Japanese sentence with its translation. */
export interface Example {
  id: number
  text: string
  translation: string
}

/** Represents one meaning of a word with all of its examples. */
export interface MeaningExamples {
  word: string
  kana: string[]
  spellings: string[]
  glosses: string[]
  examples: Example[]
}
