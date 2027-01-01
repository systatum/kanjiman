import { and, asc, eq, inArray, lt, type SQL } from "drizzle-orm"
import { LANGUAGE } from "@constants/language"
import { LevelSystem, type Level } from "@constants/levels"
import type {
  ListedReading,
  WordDetails,
  WordSummary,
} from "@constants/records/WordRecord"
import { db } from "@db/driver"
import {
  kanji,
  kanjiWords,
  meanings,
  meaningGlosses,
  readingKana,
  readingLevels,
  words,
  wordReadings,
} from "@db/schema"
import { findLevelName } from "./levelName"
import { findPlaceInList, type ListPlace } from "./places"

const GLOSSES_IN_SUMMARY = 2

function getTexts(rows: { text: string }[]): string[] {
  return rows.map(({ text }) => text)
}

class WordsRepo {
  /** Lists the words of a level, each with the most common reading that is in it. */
  async findByLevel(level: Level): Promise<WordSummary[]> {
    const rows = await db
      .select({
        id: words.id,
        text: words.text,
        readingId: wordReadings.id,
        kana: readingKana.text,
        isUsuallyKana: wordReadings.isUsuallyKana,
        gloss: meaningGlosses.text,
      })
      .from(readingLevels)
      .innerJoin(wordReadings, eq(wordReadings.id, readingLevels.readingId))
      .innerJoin(words, eq(words.id, wordReadings.wordId))
      .innerJoin(
        readingKana,
        and(
          eq(readingKana.readingId, wordReadings.id),
          eq(readingKana.position, 0),
        ),
      )
      .innerJoin(
        meanings,
        and(eq(meanings.readingId, wordReadings.id), eq(meanings.position, 0)),
      )
      .innerJoin(
        meaningGlosses,
        and(
          eq(meaningGlosses.meaningId, meanings.id),
          eq(meaningGlosses.language, LANGUAGE),
          lt(meaningGlosses.position, GLOSSES_IN_SUMMARY),
        ),
      )
      .where(eq(readingLevels.level, level))
      .orderBy(words.position, wordReadings.position, meaningGlosses.position)

    // Joins the glosses of the first reading and leaves out the other readings.
    const summaries = new Map<number, WordSummary & { readingId: number }>()
    for (const row of rows) {
      const summary = summaries.get(row.id)
      if (!summary) {
        summaries.set(row.id, row)
      } else if (summary.readingId === row.readingId) {
        summary.gloss += `, ${row.gloss}`
      }
    }
    return [...summaries.values()].map(
      ({ readingId: _, ...summary }) => summary,
    )
  }

  async findPlace(
    wordId: number,
    level: Level,
  ): Promise<ListPlace | undefined> {
    const found = await db
      .selectDistinct({ id: words.id, position: words.position })
      .from(readingLevels)
      .innerJoin(wordReadings, eq(wordReadings.id, readingLevels.readingId))
      .innerJoin(words, eq(words.id, wordReadings.wordId))
      .where(eq(readingLevels.level, level))
      .orderBy(words.position)
    return findPlaceInList(found, wordId)
  }

  async findById(wordId: number): Promise<WordDetails | undefined> {
    const [found] = await db.select().from(words).where(eq(words.id, wordId))
    if (!found) {
      return undefined
    }
    const wordKanji = await db
      .select({
        id: kanji.id,
        literal: kanji.literal,
      })
      .from(kanjiWords)
      .innerJoin(kanji, eq(kanji.id, kanjiWords.kanjiId))
      .where(eq(kanjiWords.wordId, wordId))
    return {
      id: found.id,
      text: found.text,
      kanji: wordKanji,
      readings: await this.loadReadings(eq(wordReadings.wordId, wordId)),
    }
  }

  /** Finds readings by their IDs and keeps the order of the IDs. */
  async findReadings(readingIds: number[]): Promise<ListedReading[]> {
    const readings = await this.loadReadings(
      inArray(wordReadings.id, readingIds),
    )
    const readingsById = new Map(
      readings.map((reading) => [reading.id, reading]),
    )
    return readingIds.flatMap((id) => readingsById.get(id) ?? [])
  }

  private async loadReadings(condition: SQL): Promise<ListedReading[]> {
    const readings = await db.query.wordReadings.findMany({
      where: condition,
      orderBy: asc(wordReadings.position),
      with: {
        word: true,
        kana: { orderBy: (kana) => asc(kana.position) },
        spellings: { orderBy: (spelling) => asc(spelling.position) },
        levels: true,
        meanings: {
          orderBy: (entry) => asc(entry.position),
          with: {
            glosses: {
              where: (gloss) => eq(gloss.language, LANGUAGE),
              orderBy: (gloss) => asc(gloss.position),
            },
            examples: {
              orderBy: (entry) => asc(entry.position),
              limit: 1,
              with: {
                example: {
                  with: {
                    translations: {
                      where: (entry) => eq(entry.language, LANGUAGE),
                    },
                  },
                },
              },
            },
          },
        },
      },
    })
    return readings.map((reading) => ({
      id: reading.id,
      wordId: reading.wordId,
      word: reading.word.text,
      level: {
        jlpt: findLevelName(reading.levels, LevelSystem.JLPT),
      },
      kana: getTexts(reading.kana),
      spellings: getTexts(reading.spellings),
      isUsuallyKana: reading.isUsuallyKana,
      meanings: reading.meanings.map(({ id, glosses, examples }) => {
        const [best] = examples
        return {
          id,
          glosses: getTexts(glosses),
          example: best && {
            id: best.example.id,
            text: best.example.text,
            translation: best.example.translations[0]?.text ?? "",
          },
        }
      }),
    }))
  }
}

export default new WordsRepo()
