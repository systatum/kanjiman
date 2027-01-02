import examples from "./ExamplesRepo"
import grammar from "./GrammarRepo"
import kanji from "./KanjiRepo"
import levels from "./LevelsRepo"
import { learnerRegistry } from "./RegistryRepo"
import words from "./WordsRepo"

export const repo = {
  examples,
  grammar,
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
