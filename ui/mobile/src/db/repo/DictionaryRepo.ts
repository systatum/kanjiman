import { getTableColumns, inArray, sql } from "drizzle-orm"
import type { SQLiteTable } from "drizzle-orm/sqlite-core"
import type { Scalar } from "@op-engineering/op-sqlite"
import type { Row } from "@db/dictionary/DictionaryRows"
import { db, dictionaryFile } from "@db/driver"
import * as schema from "@db/schema/dictionary"

const { kanji, examples, meanings, words, wordReadings } = schema

/** Lists each table before those that it points to, so that it can be emptied first. */
const TABLES: SQLiteTable[] = [
  schema.registry,
  schema.meaningExamples,
  schema.exampleTranslations,
  examples,
  schema.meaningGlosses,
  meanings,
  schema.grammarForms,
  schema.grammar,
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

/**
 * Writes one statement for all rows of a table. SQLite prepares a statement again for
 * each run, which takes longer than adding the row itself.
 */
function createInsert(table: SQLiteTable, rows: Row[]) {
  const keys = Object.keys(getTableColumns(table))
  const values = rows.map((row) => keys.map((key) => row[key]))
  const columns = keys.map((_, index) => sql`value ->> ${sql.raw(`${index}`)}`)
  // Needs a condition, or SQLite takes ON CONFLICT for a part of the join.
  return db
    .insert(table)
    .select(
      sql`SELECT ${sql.join(columns, sql`, `)}
        FROM json_each(${JSON.stringify(values)}) WHERE true`,
    )
    .onConflictDoNothing()
    .toSQL()
}

class DictionaryRepo {
  /** Adds rows in one transaction and skips those that are there already. */
  async add(rowsByTable: Map<SQLiteTable, Row[]>): Promise<void> {
    // Starts with the tables that others point to, or SQLite refuses the rows.
    const commands = [...TABLES].reverse().flatMap((table) => {
      const rows = rowsByTable.get(table)
      if (!rows) {
        return []
      }
      const insert = createInsert(table, rows)
      const command: [string, Scalar[]] = [
        insert.sql,
        insert.params as Scalar[],
      ]
      return [command]
    })
    await dictionaryFile.executeTogether(commands)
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
