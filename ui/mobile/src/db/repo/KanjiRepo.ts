import { and, asc, eq } from "drizzle-orm"
import { LANGUAGE } from "@constants/language"
import { LevelSystem, type Level } from "@constants/levels"
import type {
  KanjiDetails,
  KanjiSummary,
  WordGroup,
} from "@constants/records/KanjiRecord"
import { db } from "@db/driver"
import {
  kanji,
  kanjiLevels,
  kanjiWords,
  readingFurigana,
  words,
  wordReadings,
} from "@db/schema"
import { findLevelName } from "./levelName"
import { findPlaceInList, type ListPlace } from "./places"

class KanjiRepo {
  async findByLevel(level: Level): Promise<KanjiSummary[]> {
    return db
      .select({
        id: kanji.id,
        literal: kanji.literal,
      })
      .from(kanjiLevels)
      .innerJoin(kanji, eq(kanji.id, kanjiLevels.kanjiId))
      .where(eq(kanjiLevels.level, level))
      .orderBy(kanji.position)
  }

  async findPlace(
    kanjiId: number,
    level: Level,
  ): Promise<ListPlace | undefined> {
    return findPlaceInList(await this.findByLevel(level), kanjiId)
  }

  async findById(kanjiId: number): Promise<KanjiDetails | undefined> {
    const found = await db.query.kanji.findFirst({
      where: eq(kanji.id, kanjiId),
      with: {
        meanings: {
          where: (entry) => eq(entry.language, LANGUAGE),
          orderBy: (entry) => asc(entry.position),
        },
        levels: true,
      },
    })
    if (!found) {
      return undefined
    }
    return {
      id: found.id,
      literal: found.literal,
      meanings: found.meanings.map(({ text }) => text),
      level: {
        jlpt: findLevelName(found.levels, LevelSystem.JLPT),
        school: findLevelName(found.levels, LevelSystem.SCHOOL),
      },
    }
  }

  /**
   * Groups the words of a kanji by its reading in them, the most common one first and
   * words that are read as a whole last. Uses rare words only if there are no others.
   */
  async findWordGroups(kanjiId: number): Promise<WordGroup[]> {
    const coreWords = await this.findWords(kanjiId, true)
    const entries =
      coreWords.length > 0 ? coreWords : await this.findWords(kanjiId, false)
    const groups = new Map<string | undefined, WordGroup>()
    for (const { sound, ...entry } of entries) {
      const key = sound ?? undefined
      const group = groups.get(key) ?? { sound: key, words: [] }
      // Skips the second part of a word that repeats the kanji with the same reading.
      if (group.words.at(-1)?.readingId !== entry.readingId) {
        group.words.push(entry)
      }
      groups.set(key, group)
    }
    const special = groups.get(undefined)
    groups.delete(undefined)
    return [...groups.values(), ...(special ? [special] : [])]
  }

  private findWords(kanjiId: number, isCore: boolean) {
    return db
      .select({
        readingId: wordReadings.id,
        word: words.text,
        sound: readingFurigana.kana,
      })
      .from(kanjiWords)
      .innerJoin(kanji, eq(kanji.id, kanjiWords.kanjiId))
      .innerJoin(words, eq(words.id, kanjiWords.wordId))
      .innerJoin(wordReadings, eq(wordReadings.wordId, words.id))
      .leftJoin(
        readingFurigana,
        and(
          eq(readingFurigana.readingId, wordReadings.id),
          eq(readingFurigana.text, kanji.literal),
        ),
      )
      .where(
        and(eq(kanjiWords.kanjiId, kanjiId), eq(wordReadings.isCore, isCore)),
      )
      .orderBy(
        kanjiWords.position,
        wordReadings.position,
        readingFurigana.position,
      )
  }
}

export default new KanjiRepo()
