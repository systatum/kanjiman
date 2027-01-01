import { opsqlite } from "@db/driver"
import { GLOSS_LIST, KANA_LIST, SPELLING_LIST } from "./lists"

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

class ExamplesRepo {
  async findByMeaning(meaningId: number): Promise<MeaningExamples> {
    const meanings = await opsqlite.execute(
      `SELECT w.text AS word,
        ${KANA_LIST} AS kana,
        ${SPELLING_LIST} AS spellings,
        ${GLOSS_LIST} AS glosses
      FROM meaning m
      JOIN word_reading r ON r.id = m.reading_id
      JOIN word w ON w.id = r.word_id
      WHERE m.id = ?`,
      [meaningId],
    )
    const examples = await opsqlite.execute(
      `SELECT e.id, e.text, t.text AS translation
      FROM meaning_example me
      JOIN example e ON e.id = me.example_id
      JOIN example_translation t ON t.example_id = e.id AND t.language = 'en'
      WHERE me.meaning_id = ?
      ORDER BY me.position`,
      [meaningId],
    )
    const [meaning] = meanings.rows
    return {
      word: String(meaning.word),
      kana: JSON.parse(String(meaning.kana)),
      spellings: JSON.parse(String(meaning.spellings)),
      glosses: JSON.parse(String(meaning.glosses)),
      examples: examples.rows as unknown as Example[],
    }
  }
}

export default new ExamplesRepo()
