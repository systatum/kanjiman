import { opsqlite } from "@db/driver"
import type { Level } from "@constants/levels"
import type { Example } from "./ExamplesRepo"
import { GLOSS_LIST, KANA_LIST, SPELLING_LIST } from "./lists"
import { findPlace, type ListPlace } from "./places"

/** Represents a word as lists show it, with one reading and its main meaning. */
export interface WordSummary {
  id: number
  text: string
  kana: string
  gloss: string
  /** Tells that Japanese usually writes the word in kana, such as これ for 此れ. */
  isUsuallyKana: boolean
}

/** Represents one meaning of a word with its best example, if it has any. */
export interface WordMeaning {
  id: number
  glosses: string[]
  example?: Example
}

/** Represents one way to read a word, with its spoken variants in kana. */
export interface WordReading {
  id: number
  kana: string[]
  /** Lists the other ways to write the word with this reading. */
  spellings: string[]
  isUsuallyKana: boolean
  meanings: WordMeaning[]
}

/** Represents a word with everything that its own screen shows. */
export interface WordDetails {
  id: number
  text: string
  readings: WordReading[]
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

const LEVEL_WORDS = `
  SELECT DISTINCT w.id, w.position
  FROM reading_level rl
  JOIN word_reading r ON r.id = rl.reading_id
  JOIN word w ON w.id = r.word_id
  WHERE rl.level = ?
`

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

  findPlace(wordId: number, level: Level): Promise<ListPlace | undefined> {
    return findPlace(LEVEL_WORDS, level, wordId)
  }

  async findById(wordId: number): Promise<WordDetails | undefined> {
    const words = await opsqlite.execute("SELECT text FROM word WHERE id = ?", [
      wordId,
    ])
    const [word] = words.rows
    if (!word) {
      return undefined
    }
    const readings = await opsqlite.execute(
      `SELECT r.id,
        ${KANA_LIST} AS kana,
        ${SPELLING_LIST} AS spellings,
        r.is_usually_kana AS isUsuallyKana
      FROM word_reading r
      WHERE r.word_id = ?
      ORDER BY r.position`,
      [wordId],
    )
    const meanings = await this.findMeanings(wordId)
    return {
      id: wordId,
      text: String(word.text),
      readings: readings.rows.map((row) => ({
        id: Number(row.id),
        kana: JSON.parse(String(row.kana)),
        spellings: JSON.parse(String(row.spellings)),
        isUsuallyKana: row.isUsuallyKana === 1,
        meanings: meanings.get(Number(row.id)) ?? [],
      })),
    }
  }

  /** Finds the meanings of a word, grouped by the ID of their reading. */
  private async findMeanings(
    wordId: number,
  ): Promise<Map<number, WordMeaning[]>> {
    const result = await opsqlite.execute(
      `SELECT m.id, m.reading_id AS readingId,
        ${GLOSS_LIST} AS glosses,
        e.id AS exampleId, e.text, t.text AS translation
      FROM word_reading r
      JOIN meaning m ON m.reading_id = r.id
      LEFT JOIN meaning_example me ON me.meaning_id = m.id AND me.position = 0
      LEFT JOIN example e ON e.id = me.example_id
      LEFT JOIN example_translation t
        ON t.example_id = e.id AND t.language = 'en'
      WHERE r.word_id = ?
      ORDER BY r.position, m.position`,
      [wordId],
    )
    const meanings = new Map<number, WordMeaning[]>()
    for (const row of result.rows) {
      const readingId = Number(row.readingId)
      const meaning: WordMeaning = {
        id: Number(row.id),
        glosses: JSON.parse(String(row.glosses)),
      }
      if (row.exampleId !== null) {
        meaning.example = {
          id: Number(row.exampleId),
          text: String(row.text),
          translation: String(row.translation ?? ""),
        }
      }
      meanings.set(readingId, [...(meanings.get(readingId) ?? []), meaning])
    }
    return meanings
  }
}

export default new WordsRepo()
