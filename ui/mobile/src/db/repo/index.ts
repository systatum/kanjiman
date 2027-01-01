import examples from "./ExamplesRepo"
import kanji from "./KanjiRepo"
import levels from "./LevelsRepo"
import registry from "./RegistryRepo"
import words from "./WordsRepo"

export const repo = {
  examples,
  kanji,
  levels,
  registry,
  words,
}

// Re-exports these, so that tests only need to mock this module.
export { prepareDictionary } from "@db/dictionary"
export { runMigrations } from "@db/migrate"
