import fs from "node:fs"
import { decompress } from "fzstd"
import type { SQLiteColumn, SQLiteTable } from "drizzle-orm/sqlite-core"
import { asc, isNotNull } from "drizzle-orm"
import type {
  DatasetExample,
  DatasetGrammar,
  DatasetKanji,
  DatasetReading,
  DatasetWord,
} from "@db/dictionary/dataset"
import { db } from "@db/driver"
import { prepareDictionary } from "@db/repo"
import * as schema from "@db/schema/dictionary"

const PIECE_SIZE = 1_000_000
const IMPORT_TIMEOUT = 180_000

const mockBytes = decompress(
  new Uint8Array(fs.readFileSync("../../data/dist/kanjiman.json.zst")),
)

async function* mockReadDataset() {
  for (let start = 0; start < mockBytes.length; start += PIECE_SIZE) {
    const end = start + PIECE_SIZE
    yield { bytes: mockBytes.subarray(start, end), progress: 0 }
  }
}

jest.mock("@services/dataset", () => ({
  readDataset: mockReadDataset,
  readDatasetStart: async () => mockBytes.slice(0, PIECE_SIZE),
}))

const dataset: {
  kanji: Record<string, DatasetKanji>
  grammar: Record<string, DatasetGrammar>
  words: Record<string, DatasetWord>
  examples: Record<string, DatasetExample>
} = JSON.parse(new TextDecoder().decode(mockBytes))
const kanji = Object.entries(dataset.kanji)
const grammar = Object.entries(dataset.grammar)
const words = Object.entries(dataset.words)
const readings = words.flatMap(([, word]) => word.readings)
const meanings = [...readings, ...grammar.map(([, entry]) => entry)].flatMap(
  (entry) => entry.meanings,
)

type List = [owner: number, entries: unknown[]]

/** Joins each list with its owner, so that a difference names where it is. */
function describeLists(lists: List[]): string[] {
  return lists
    .filter(([, entries]) => entries.length > 0)
    .sort(([first], [second]) => first - second)
    .map(([owner, entries]) => `${owner}: ${entries.join("|")}`)
}

/** Reads the lists of a table in the order of their positions. */
async function readLists(
  table: SQLiteTable & { position: SQLiteColumn },
  owner: SQLiteColumn,
  value: SQLiteColumn,
): Promise<string[]> {
  const rows = await db
    .select({ owner, value })
    .from(table)
    .where(isNotNull(owner))
    .orderBy(asc(owner), asc(table.position))
  const lists = new Map<number, unknown[]>()
  for (const row of rows) {
    const id = row.owner as number
    const entries = lists.get(id) ?? []
    entries.push(row.value)
    lists.set(id, entries)
  }
  return describeLists([...lists])
}

/** Fails with the first difference, since printing whole tables takes minutes. */
function expectSameLists(stored: string[], lists: List[]): void {
  const expected = describeLists(lists)
  const index = expected.findIndex((entry, at) => entry !== stored[at])
  expect(stored[index]).toBe(expected[index])
  expect(stored).toHaveLength(expected.length)
}

function listByReading(pick: (reading: DatasetReading) => unknown[]): List[] {
  return readings.map((reading) => [Number(reading.jmdict_id), pick(reading)])
}

describe("the order of the bundled dataset", () => {
  beforeAll(async () => {
    await new Promise<void>((resolve, reject) => {
      prepareDictionary({ onProgress: () => {}, onComplete: resolve }).catch(
        reject,
      )
    })
  }, IMPORT_TIMEOUT)

  it("is kept for kanji, grammar and words", async () => {
    const storedKanji = await db
      .select({ text: schema.kanji.literal })
      .from(schema.kanji)
      .orderBy(schema.kanji.position)
    const storedGrammar = await db
      .select({ text: schema.grammar.pattern })
      .from(schema.grammar)
      .orderBy(schema.grammar.position)
    const storedWords = await db
      .select({ text: schema.words.text })
      .from(schema.words)
      .orderBy(schema.words.position)

    const join = (rows: { text: string }[]) =>
      rows.map(({ text }) => text).join("|")
    expect(join(storedKanji) === Object.keys(dataset.kanji).join("|")).toBe(
      true,
    )
    expect(join(storedGrammar)).toBe(Object.keys(dataset.grammar).join("|"))
    expect(join(storedWords) === Object.keys(dataset.words).join("|")).toBe(
      true,
    )
  })

  it("is kept for the meanings, strokes and words of a kanji", async () => {
    const { kanjiMeanings, kanjiStrokes, kanjiWords } = schema
    expectSameLists(
      await readLists(kanjiMeanings, kanjiMeanings.kanjiId, kanjiMeanings.text),
      kanji.map(([, { id, meanings: texts }]) => [id, texts?.en ?? []]),
    )
    expectSameLists(
      await readLists(kanjiStrokes, kanjiStrokes.kanjiId, kanjiStrokes.path),
      kanji.map(([, { id, strokes = [] }]) => [id, strokes]),
    )
    expectSameLists(
      await readLists(kanjiWords, kanjiWords.kanjiId, kanjiWords.wordId),
      kanji.map(([, { id, words: texts = [] }]) => [
        id,
        texts.map((text) => dataset.words[text].id),
      ]),
    )
  })

  it("is kept for the parts, without codes that no font can show", async () => {
    const { kanjiParts } = schema
    expectSameLists(
      await readLists(kanjiParts, kanjiParts.kanjiId, kanjiParts.text),
      kanji.map(([, { id, parts = [] }]) => [
        id,
        parts.filter((part) => [...part].length === 1),
      ]),
    )
  })

  it("is kept for the sound families", async () => {
    const { soundFamilyMembers } = schema
    const families = new Map(
      kanji.flatMap(([, { phonetic }]) =>
        phonetic ? [[phonetic.component, phonetic.family] as const] : [],
      ),
    )
    expectSameLists(
      await readLists(
        soundFamilyMembers,
        soundFamilyMembers.familyId,
        soundFamilyMembers.kanjiId,
      ),
      [...families].map(([component, family]) => [
        dataset.kanji[component].id,
        family.map((literal) => dataset.kanji[literal].id),
      ]),
    )
  })

  it("is kept for the readings of a word and their texts", async () => {
    const { readingFurigana, readingKana, readingSpellings, wordReadings } =
      schema
    expectSameLists(
      await readLists(wordReadings, wordReadings.wordId, wordReadings.id),
      words.map(([, word]) => [
        word.id,
        word.readings.map((reading) => reading.jmdict_id),
      ]),
    )
    expectSameLists(
      await readLists(readingKana, readingKana.readingId, readingKana.text),
      listByReading(({ kana }) => kana.map(({ text }) => text)),
    )
    expectSameLists(
      await readLists(
        readingFurigana,
        readingFurigana.readingId,
        readingFurigana.text,
      ),
      listByReading(({ furigana = [] }) => furigana.map(({ t }) => t)),
    )
    expectSameLists(
      await readLists(
        readingSpellings,
        readingSpellings.readingId,
        readingSpellings.text,
      ),
      listByReading(({ spellings }) => spellings),
    )
  })

  it("is kept for meanings, glosses and examples", async () => {
    const { meaningExamples, meaningGlosses } = schema
    expectSameLists(
      await readLists(
        schema.meanings,
        schema.meanings.readingId,
        schema.meanings.id,
      ),
      listByReading((reading) => reading.meanings.map(({ id }) => id)),
    )
    expectSameLists(
      await readLists(
        schema.meanings,
        schema.meanings.grammarId,
        schema.meanings.id,
      ),
      grammar.map(([, entry]) => [
        entry.id,
        entry.meanings.map((meaning) => meaning.id),
      ]),
    )
    expectSameLists(
      await readLists(
        meaningGlosses,
        meaningGlosses.meaningId,
        meaningGlosses.text,
      ),
      meanings.map(({ id, gloss }) => [id, gloss.en]),
    )
    expectSameLists(
      await readLists(
        meaningExamples,
        meaningExamples.meaningId,
        meaningExamples.exampleId,
      ),
      meanings.map(({ id, examples = [] }) => [id, examples]),
    )
  })

  it("is kept for the parts of each sentence and their readings", async () => {
    const stored = await db
      .select()
      .from(schema.examples)
      .orderBy(schema.examples.id)

    const expected = Object.entries(dataset.examples)
      .map(([id, { ja }]) => ({ id: Number(id), furigana: ja }))
      .sort((first, second) => first.id - second.id)
    // Compares texts, since printing a difference of the whole table takes minutes.
    const index = expected.findIndex(
      (example, at) => JSON.stringify(example) !== JSON.stringify(stored[at]),
    )
    expect(stored[index]).toEqual(expected[index])
    expect(stored).toHaveLength(expected.length)
  })
})
