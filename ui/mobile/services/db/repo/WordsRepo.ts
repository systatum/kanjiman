import { opsqlite } from "@db/driver"
import type { Level } from "@constants/levels"

/** Represents a word as lists show it, with one reading and its main meaning. */
export interface WordSummary {
  id: number
  text: string
  kana: string
  gloss: string
  /** Tells that Japanese usually writes the word in kana, such as これ for 此れ. */
  isUsuallyKana: boolean
}

/** Joins the first glosses of the main meaning of reading r, such as person, someone. */
const SHORT_GLOSS = `(
  SELECT group_concat(text, ', ') FROM (
    SELECT g.text FROM meaning m
    JOIN meaning_gloss g ON g.meaning_id = m.id AND g.language = 'en'
    WHERE m.reading_id = r.id AND m.position = 0
    ORDER BY g.position LIMIT 2
  )
)`

const MAIN_KANA = `(
  SELECT text FROM reading_kana WHERE reading_id = r.id AND position = 0
)`

class WordsRepo {
  /** Lists the words of a level, each with the most common reading that is in it. */
  async findByLevel(level: Level): Promise<WordSummary[]> {
    const result = await opsqlite.execute(
      `SELECT w.id, w.text,
        ${MAIN_KANA} AS kana,
        ${SHORT_GLOSS} AS gloss,
        r.is_usually_kana AS isUsuallyKana
      FROM (
        SELECT r.word_id, MIN(r.position) AS position
        FROM reading_level rl
        JOIN word_reading r ON r.id = rl.reading_id
        WHERE rl.level = ?
        GROUP BY r.word_id
      ) first
      JOIN word_reading r
        ON r.word_id = first.word_id AND r.position = first.position
      JOIN word w ON w.id = r.word_id
      ORDER BY w.position`,
      [level],
    )
    return result.rows.map((row) => ({
      ...(row as unknown as WordSummary),
      isUsuallyKana: row.isUsuallyKana === 1,
    }))
  }
}

export default new WordsRepo()
