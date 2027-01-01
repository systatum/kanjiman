import { and, asc, eq, inArray, ne } from "drizzle-orm"
import { alias } from "drizzle-orm/sqlite-core"
import { LANGUAGE } from "@constants/language"
import { LevelSystem, type Level } from "@constants/levels"
import type {
  KanjiDetails,
  KanjiPart,
  KanjiSummary,
  KanjiWithMeaning,
  SoundFamily,
  WordGroup,
} from "@constants/records/KanjiRecord"
import { db } from "@db/driver"
import {
  kanji,
  kanjiLevels,
  kanjiMeanings,
  kanjiParts,
  kanjiStrokes,
  kanjiWords,
  readingFurigana,
  soundFamilies,
  soundFamilyMembers,
  words,
  wordReadings,
} from "@db/schema/dictionary"
import { findLevelName } from "./levelName"
import { findPlaceInList, type ListPlace } from "./places"
import { isWrittenWithKanji } from "./spelling"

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
   * words that are read as a whole last. Uses rare words only if there are no others,
   * and words with the kanji in another spelling only if nothing else shows it.
   */
  async findWordGroups(kanjiId: number): Promise<WordGroup[]> {
    const found = await this.findWords(kanjiId)
    const written = found.filter(({ isWritten }) => isWritten)
    const shown = written.length > 0 ? written : found
    const coreWords = shown.filter(({ isCore }) => isCore)
    const entries = coreWords.length > 0 ? coreWords : shown
    const groups = new Map<string | undefined, WordGroup>()
    for (const { sound, readingId, word } of entries) {
      const key = sound ?? undefined
      const group = groups.get(key) ?? { sound: key, words: [] }
      // Skips the second part of a word that repeats the kanji with the same reading.
      if (group.words.at(-1)?.readingId !== readingId) {
        group.words.push({ readingId, word })
      }
      groups.set(key, group)
    }
    const special = groups.get(undefined)
    groups.delete(undefined)
    return [...groups.values(), ...(special ? [special] : [])]
  }

  /** Lists the SVG path of each stroke in the order of writing. */
  async findStrokes(kanjiId: number): Promise<string[]> {
    const strokes = await db
      .select({ path: kanjiStrokes.path })
      .from(kanjiStrokes)
      .where(eq(kanjiStrokes.kanjiId, kanjiId))
      .orderBy(kanjiStrokes.position)
    return strokes.map(({ path }) => path)
  }

  /**
   * Lists the parts that a kanji is made of, without the parts inside them. A kanji
   * that cannot be taken apart, such as 生, is its own part.
   */
  async findParts(kanjiId: number): Promise<KanjiPart[]> {
    const rows = await db
      .select({
        literal: kanjiParts.text,
        kanjiId: kanji.id,
        meaning: kanjiMeanings.text,
      })
      .from(kanjiParts)
      .leftJoin(kanji, eq(kanji.literal, kanjiParts.text))
      .leftJoin(
        kanjiMeanings,
        and(
          eq(kanjiMeanings.kanjiId, kanji.id),
          eq(kanjiMeanings.language, LANGUAGE),
        ),
      )
      .where(eq(kanjiParts.kanjiId, kanjiId))
      .orderBy(kanjiParts.position, kanjiMeanings.position)
    const parts = new Map<string, KanjiPart>()
    for (const { literal, meaning, ...row } of rows) {
      const part = parts.get(literal) ?? {
        literal,
        kanjiId: row.kanjiId ?? undefined,
        meanings: [],
      }
      if (meaning) {
        part.meanings.push(meaning)
      }
      parts.set(literal, part)
    }

    const all = [...parts.values()]
    const others = all.filter((part) => part.kanjiId !== kanjiId)
    const nested = await this.findNestedParts(others)
    const direct = others.filter(({ literal }) => !nested.has(literal))
    return direct.length > 0 ? direct : all
  }

  /** Finds other kanji with a part, the most common ones first. */
  async findByPart(
    part: string,
    options: { without: number; limit: number },
  ): Promise<KanjiWithMeaning[]> {
    const { without, limit } = options
    const found = await db
      .select({
        id: kanji.id,
        literal: kanji.literal,
        meaning: kanjiMeanings.text,
      })
      .from(kanjiParts)
      .innerJoin(kanji, eq(kanji.id, kanjiParts.kanjiId))
      .leftJoin(
        kanjiMeanings,
        and(
          eq(kanjiMeanings.kanjiId, kanji.id),
          eq(kanjiMeanings.language, LANGUAGE),
          eq(kanjiMeanings.position, 0),
        ),
      )
      .where(
        and(
          eq(kanjiParts.text, part),
          ne(kanji.literal, part),
          ne(kanji.id, without),
        ),
      )
      .orderBy(kanji.position)
      .limit(limit)
    return found.map(({ meaning, ...entry }) => ({
      ...entry,
      meaning: meaning ?? undefined,
    }))
  }

  async findSoundFamily(kanjiId: number): Promise<SoundFamily | undefined> {
    const [family] = await db
      .select({
        id: soundFamilies.kanjiId,
        sound: soundFamilies.sound,
        component: kanji.literal,
      })
      .from(soundFamilyMembers)
      .innerJoin(
        soundFamilies,
        eq(soundFamilies.kanjiId, soundFamilyMembers.familyId),
      )
      .innerJoin(kanji, eq(kanji.id, soundFamilies.kanjiId))
      .where(
        and(
          eq(soundFamilyMembers.kanjiId, kanjiId),
          eq(soundFamilyMembers.isMain, true),
        ),
      )
    if (!family) {
      return undefined
    }
    const members = await db
      .select({
        id: kanji.id,
        literal: kanji.literal,
      })
      .from(soundFamilyMembers)
      .innerJoin(kanji, eq(kanji.id, soundFamilyMembers.kanjiId))
      .where(
        and(
          eq(soundFamilyMembers.familyId, family.id),
          ne(soundFamilyMembers.kanjiId, kanjiId),
        ),
      )
      .orderBy(soundFamilyMembers.position)
    const { component, sound } = family
    return {
      component,
      sound,
      members,
    }
  }

  /** Finds which of the parts also belong to another one of them. */
  private async findNestedParts(parts: KanjiPart[]): Promise<Set<string>> {
    const owner = alias(kanji, "owner")
    const nested = await db
      .selectDistinct({ text: kanjiParts.text })
      .from(kanjiParts)
      .innerJoin(owner, eq(owner.id, kanjiParts.kanjiId))
      .where(
        and(
          inArray(
            owner.literal,
            parts.map(({ literal }) => literal),
          ),
          ne(kanjiParts.text, owner.literal),
        ),
      )
    return new Set(nested.map(({ text }) => text))
  }

  private findWords(kanjiId: number) {
    return db
      .select({
        readingId: wordReadings.id,
        word: words.text,
        sound: readingFurigana.kana,
        isCore: wordReadings.isCore,
        isWritten: isWrittenWithKanji.mapWith(Boolean),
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
      .where(eq(kanjiWords.kanjiId, kanjiId))
      .orderBy(
        kanjiWords.position,
        wordReadings.position,
        readingFurigana.position,
      )
  }
}

export default new KanjiRepo()
