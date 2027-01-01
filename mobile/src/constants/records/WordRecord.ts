/** Represents a word as lists show it, with one reading and its main meaning. */
export interface WordSummary {
  id: number
  text: string
  kana: string
  gloss: string
  /** Tells that Japanese usually writes the word in kana, such as これ for 此れ. */
  isUsuallyKana: boolean
}
