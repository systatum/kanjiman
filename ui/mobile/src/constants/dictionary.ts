/** Names the stages of filling the dictionary. The database keeps these numbers. */
export const DictionaryStage = {
  /** Nothing is there that this app can use. */
  EMPTY: 0,
  /** Some rows are there, and the others are still missing. */
  STARTED: 1,
  COMPLETE: 2,
} as const

export type DictionaryStage =
  (typeof DictionaryStage)[keyof typeof DictionaryStage]

/** Tells how far the dictionary is filled, and from which dataset. */
export interface DictionaryState {
  stage: DictionaryStage
  version: string
}
