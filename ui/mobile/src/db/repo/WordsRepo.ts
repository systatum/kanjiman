import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  lt,
  type SQL,
} from "drizzle-orm"
import { alias } from "drizzle-orm/sqlite-core"
import { LANGUAGE } from "@constants/language"
import { LevelSystem, type Level } from "@constants/levels"
import type {
  ListedReading,
  SampleWord,
  WordDetails,
  WordSummary,
} from "@constants/records/WordRecord"
import { db } from "@db/driver"
import {
  kanji,
  kanjiWords,
  meanings,
  meaningGlosses,
  readingFurigana,
  readingKana,
  readingLevels,
  words,
  wordReadings,
} from "@db/schema/dictionary"
import { toHiragana } from "@db/dictionary/sounds"
import { findLevelName } from "./levelName"
import { findPlaceInList, type ListPlace } from "./places"
import { isWrittenWithKanji } from "./spelling"

const GLOSSES_IN_SUMMARY = 2

function getTexts(rows: { text: string }[]): string[] {
  return rows.map(({ text }) => text)
}

/** Keeps one of the texts that only differ in script, such as くるま and クルマ. */
function removeSameSounds(texts: string[]): string[] {
  const sounds = texts.map(toHiragana)
  return texts.filter((_, index) => sounds.indexOf(sounds[index]) === index)
}

class WordsRepo {
  /**
   * Lists the words of a level with their readings in it. The most common one comes first
   * and gives the meaning. So 一 is いち in N5 and ひと in N2.
   */
  async findByLevel(level: Level): Promise<WordSummary[]> {
    const rows = await db
      .select({
        id: words.id,
        text: words.text,
        readingId: wordReadings.id,
        gloss: meaningGlosses.text,
      })
      .from(readingLevels)
      .innerJoin(wordReadings, eq(wordReadings.id, readingLevels.readingId))
      .innerJoin(words, eq(words.id, wordReadings.wordId))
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

    const kanaByWord = await this.findKanaByWord(level)
    // Joins the glosses of the first reading and leaves out the other readings.
    const summaries = new Map<number, WordSummary & { readingId: number }>()
    for (const row of rows) {
      const summary = summaries.get(row.id)
      if (!summary) {
        const kana = kanaByWord.get(row.id) ?? []
        summaries.set(row.id, { ...row, kana: removeSameSounds(kana) })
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

  /**
   * Finds common words made with the given kanji. Prefers a word with several of them,
   * such as 時間 for 時 and 間, and then lists it only once.
   */
  async findMadeWith(kanjiIds: number[]): Promise<SampleWord[]> {
    const found = await Promise.all(
      kanjiIds.map((id) => this.findReadingMadeWith(id, kanjiIds)),
    )
    return this.loadSamples([...new Set(found.flatMap((id) => id ?? []))])
  }

  /**
   * Finds a common word for each kanji, if possible one that reads it with the sound.
   * The keys are the IDs of the kanji.
   */
  async findWithSound(
    kanjiIds: number[],
    sound: string,
  ): Promise<Map<number, SampleWord>> {
    const readingIds = await Promise.all(
      kanjiIds.map((id) => this.findReadingWithSound(id, toHiragana(sound))),
    )
    const samples = await this.loadSamples(readingIds.flatMap((id) => id ?? []))
    return new Map(
      kanjiIds.flatMap((kanjiId, index) => {
        const sample = samples.find(
          ({ readingId }) => readingId === readingIds[index],
        )
        return sample ? [[kanjiId, sample] as const] : []
      }),
    )
  }

  /** Finds the kana of the readings in a level. The keys are the IDs of the words. */
  private async findKanaByWord(level: Level): Promise<Map<number, string[]>> {
    const rows = await db
      .select({ wordId: wordReadings.wordId, text: readingKana.text })
      .from(readingLevels)
      .innerJoin(wordReadings, eq(wordReadings.id, readingLevels.readingId))
      .innerJoin(readingKana, eq(readingKana.readingId, wordReadings.id))
      .where(eq(readingLevels.level, level))
      .orderBy(wordReadings.position, readingKana.position)
    const kanaByWord = new Map<number, string[]>()
    for (const { wordId, text } of rows) {
      const texts = kanaByWord.get(wordId)
      if (texts) {
        texts.push(text)
      } else {
        kanaByWord.set(wordId, [text])
      }
    }
    return kanaByWord
  }

  private async findReadingMadeWith(
    kanjiId: number,
    kanjiIds: number[],
  ): Promise<number | undefined> {
    const partner = alias(kanjiWords, "partner")
    const [found] = await db
      .select({ id: wordReadings.id })
      .from(kanjiWords)
      .innerJoin(
        partner,
        and(
          eq(partner.wordId, kanjiWords.wordId),
          inArray(partner.kanjiId, kanjiIds),
        ),
      )
      .innerJoin(kanji, eq(kanji.id, kanjiWords.kanjiId))
      .innerJoin(words, eq(words.id, kanjiWords.wordId))
      .innerJoin(wordReadings, eq(wordReadings.wordId, words.id))
      .where(
        and(
          eq(kanjiWords.kanjiId, kanjiId),
          eq(wordReadings.isCore, true),
          isWrittenWithKanji,
        ),
      )
      .groupBy(wordReadings.id)
      .orderBy(
        desc(count(partner.kanjiId)),
        kanjiWords.position,
        wordReadings.position,
      )
      .limit(1)
    return found?.id
  }

  private async findReadingWithSound(
    kanjiId: number,
    sound: string,
  ): Promise<number | undefined> {
    const [found] = await db
      .select({ id: wordReadings.id })
      .from(kanjiWords)
      .innerJoin(kanji, eq(kanji.id, kanjiWords.kanjiId))
      .innerJoin(words, eq(words.id, kanjiWords.wordId))
      .innerJoin(wordReadings, eq(wordReadings.wordId, words.id))
      .leftJoin(
        readingFurigana,
        and(
          eq(readingFurigana.readingId, wordReadings.id),
          eq(readingFurigana.text, kanji.literal),
          eq(readingFurigana.kana, sound),
        ),
      )
      .where(eq(kanjiWords.kanjiId, kanjiId))
      .orderBy(
        desc(isWrittenWithKanji),
        desc(wordReadings.isCore),
        desc(isNotNull(readingFurigana.kana)),
        kanjiWords.position,
        wordReadings.position,
      )
      .limit(1)
    return found?.id
  }

  private async loadSamples(readingIds: number[]): Promise<SampleWord[]> {
    const readings = await this.findReadings(readingIds)
    return readings.map(({ id, wordId, word, kana, meanings: [main] }) => ({
      readingId: id,
      wordId,
      text: word,
      kana: kana[0],
      glosses: main.glosses.slice(0, GLOSSES_IN_SUMMARY),
    }))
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
      levels: reading.levels.map(({ level }) => level),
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
