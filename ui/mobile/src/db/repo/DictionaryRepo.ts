import { fillPlaceholders, getTableColumns, inArray, sql } from "drizzle-orm"
import type { SQLiteTable } from "drizzle-orm/sqlite-core"
import type { Scalar } from "@op-engineering/op-sqlite"
import type { Row } from "@db/dictionary/DictionaryRows"
import { db, opsqlite } from "@db/driver"
import * as schema from "@db/schema"

const { kanji, examples, meanings, words, wordReadings } = schema

const TABLES: SQLiteTable[] = [
  schema.meaningExamples,
  schema.exampleTranslations,
  examples,
  schema.meaningGlosses,
  meanings,
  schema.readingLevels,
  schema.readingFurigana,
  schema.readingSpellings,
  schema.readingKana,
  wordReadings,
  schema.kanjiWords,
  words,
  schema.kanjiLevels,
  schema.soundFamilyMembers,
  schema.soundFamilies,
  schema.kanjiParts,
  schema.kanjiStrokes,
  schema.kanjiMeanings,
  kanji,
]

function createInsert(table: SQLiteTable) {
  const placeholders = Object.keys(getTableColumns(table)).map((key) => [
    key,
    sql.placeholder(key),
  ])
  return db
    .insert(table)
    .values(Object.fromEntries(placeholders))
    .onConflictDoNothing()
    .toSQL()
}

class DictionaryRepo {
  /** Adds rows in one transaction and skips those that are there already. */
  async add(rowsByTable: Map<SQLiteTable, Row[]>): Promise<void> {
    const commands = [...rowsByTable].map(
      ([table, rows]): [string, Scalar[][]] => {
        const insert = createInsert(table)
        const values = rows.map(
          (row) => fillPlaceholders(insert.params, row) as Scalar[],
        )
        return [insert.sql, values]
      },
    )
    await opsqlite.executeBatch(commands)
  }

  async markCore(readingIds: number[]): Promise<void> {
    await db
      .update(wordReadings)
      .set({ isCore: true })
      .where(inArray(wordReadings.id, readingIds))
  }

  async clear(): Promise<void> {
    for (const table of TABLES) {
      await db.delete(table)
    }
  }
}

export default new DictionaryRepo()
