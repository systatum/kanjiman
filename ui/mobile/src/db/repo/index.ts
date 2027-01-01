import examples from "./ExamplesRepo"
import kanji from "./KanjiRepo"
import levels from "./LevelsRepo"
import { learnerRegistry } from "./RegistryRepo"
import words from "./WordsRepo"

export const repo = {
  examples,
  kanji,
  levels,
  registry: learnerRegistry,
  words,
}

// Re-exports these, so that tests only need to mock this module.
export {
  onDictionaryDamage,
  openLearnerData,
  prepareDictionary,
  repairDictionary,
} from "@db/startup"
