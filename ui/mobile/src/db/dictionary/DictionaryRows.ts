import type { SQLiteTable } from "drizzle-orm/sqlite-core"
import type { Level } from "@constants/levels"
import * as schema from "@db/schema/dictionary"
import type {
  DatasetExample,
  DatasetGrammar,
  DatasetKanji,
  DatasetMeaning,
  DatasetReading,
  DatasetWord,
} from "./dataset"
import type { Entry } from "./EntryReader"
import { findJLPTLevel, findKanjiLevels, findWordYear } from "./levels"
import { findShownKanji, findSounds } from "./sounds"

export type Row = Record<string, unknown>

// Rare words are in N1 too, so that level says nothing about a word.
const UNLISTED_LEVEL = "N1"

interface KnownKanji {
  id: number
  level: DatasetKanji["level"]
  sounds: string[]
  words: string[]
  /** Names the part that gives the kanji its sound. */
  family?: string
}

type SoundFamily = NonNullable<DatasetKanji["phonetic"]>

/** Represents a rare reading that may still be the only one to show a kanji. */
interface RareReading {
  id: number
  shownKanji: string[]
  levels: Level[]
}

interface ExampleUse {
  meaningId: number
  position: number
}

/** Tells whether a reading belongs into the levels. */
function isCoreReading({ common, level }: DatasetReading): boolean {
  return common || level.jlpt !== UNLISTED_LEVEL
}

/** Rejects codes that stand for a part without a character, such as CDP-8BC4. */
function isSingleCharacter(text: string): boolean {
  return [...text].length === 1
}

/**
 * Turns the entries of the dataset into the rows of each table. Holds only what later
 * entries need, so the kanji must come before the words.
 */
export class DictionaryRows {
  /** Counts the rows that take returns next. */
  count = 0
  /** Turns true at the first rare word, since the dataset lists those last. */
  hasAllCoreWords = false

  private rows = new Map<SQLiteTable, Row[]>()
  private readonly kanji = new Map<string, KnownKanji>()
  private readonly families = new Map<string, SoundFamily>()
  private grammarCount = 0
  private readonly wordIds = new Map<string, number>()
  private readonly shownKanji = new Set<string>()
  private readonly rareReadings = new Map<string, RareReading[]>()
  /** Holds the meanings that wait for an example, which comes later in the dataset. */
  private readonly exampleUses = new Map<number, ExampleUse[]>()

  addEntry({ section, key, value }: Entry): void {
    if (section === "kanji") {
      this.addKanji(key, value as DatasetKanji)
    } else if (section === "grammar") {
      this.addGrammar(key, value as DatasetGrammar)
    } else if (section === "words") {
      this.addWord(key, value as DatasetWord)
    } else if (section === "examples") {
      this.addExample(Number(key), value as DatasetExample)
    }
  }

  /**
   * Links the kanji to the words read so far, and to their sound families. Pauses
   * after each of them, so that the rows can be saved in between.
   */
  *linkKanji(): Generator<void, void> {
    for (const { id: kanjiId, words } of this.kanji.values()) {
      words.forEach((text, position) => {
        const wordId = this.wordIds.get(text)
        if (wordId !== undefined) {
          this.add(schema.kanjiWords, { kanjiId, position, wordId })
        }
      })
      yield
    }
    for (const family of this.families.values()) {
      this.addSoundFamily(family)
      yield
    }
  }

  /**
   * Adds the first word that shows each kanji of a level that no core one covers, and
   * returns the readings to mark as core.
   */
  addUncoveredReadings(): number[] {
    const added = new Map<number, RareReading>()
    for (const [literal, { level = {}, words }] of this.kanji) {
      const isInLevel = Boolean(level.jlpt || level.grade)
      if (!isInLevel || this.shownKanji.has(literal)) {
        continue
      }
      const first = words
        .flatMap((text) => this.rareReadings.get(text) ?? [])
        .find(({ shownKanji }) => shownKanji.includes(literal))
      if (first) {
        added.set(first.id, first)
      }
    }
    for (const { id, levels } of added.values()) {
      this.addReadingLevels(id, levels)
    }
    return [...added.keys()]
  }

  /** Returns the rows since the last call, by table. */
  take(): Map<SQLiteTable, Row[]> {
    const { rows } = this
    this.rows = new Map()
    this.count = 0
    return rows
  }

  private add(table: SQLiteTable, row: Row): void {
    const rows = this.rows.get(table)
    if (rows) {
      rows.push(row)
    } else {
      this.rows.set(table, [row])
    }
    this.count += 1
  }

  /** Numbers the texts of a list, so that the database keeps their order. */
  private addTexts(table: SQLiteTable, owner: Row, texts: string[]): void {
    texts.forEach((text, position) =>
      this.add(table, { ...owner, position, text }),
    )
  }

  private addTranslations(
    table: SQLiteTable,
    owner: Row,
    textsByLanguage: Record<string, string[]> = {},
  ): void {
    for (const [language, texts] of Object.entries(textsByLanguage)) {
      this.addTexts(table, { ...owner, language }, texts)
    }
  }

  private addKanji(literal: string, kanji: DatasetKanji): void {
    const { id, level, words = [], strokes = [], parts = [], phonetic } = kanji
    this.add(schema.kanji, {
      id,
      literal,
      position: this.kanji.size,
      strokeCount: kanji.stroke_count,
    })
    this.addTranslations(schema.kanjiMeanings, { kanjiId: id }, kanji.meanings)
    strokes.forEach((path, position) =>
      this.add(schema.kanjiStrokes, { kanjiId: id, position, path }),
    )
    parts.forEach((text, position) => {
      if (isSingleCharacter(text)) {
        this.add(schema.kanjiParts, { kanjiId: id, position, text })
      }
    })
    if (phonetic) {
      this.families.set(phonetic.component, phonetic)
    }
    for (const kanjiLevel of findKanjiLevels(kanji)) {
      this.add(schema.kanjiLevels, { level: kanjiLevel, kanjiId: id })
    }
    this.kanji.set(literal, {
      id,
      level,
      sounds: findSounds(kanji),
      words,
      family: phonetic?.component,
    })
  }

  private addSoundFamily({ component, reading, family }: SoundFamily): void {
    const familyId = this.kanji.get(component)?.id
    this.add(schema.soundFamilies, { kanjiId: familyId, sound: reading })
    family.forEach((literal, position) => {
      const member = this.kanji.get(literal)
      this.add(schema.soundFamilyMembers, {
        familyId,
        position,
        kanjiId: member?.id,
        isMain: member?.family === component,
      })
    })
  }

  private addGrammar(pattern: string, grammar: DatasetGrammar): void {
    const { id, forms, meanings, level } = grammar
    this.add(schema.grammar, {
      id,
      pattern,
      position: this.grammarCount,
      level: findJLPTLevel(level.jlpt),
    })
    this.grammarCount += 1
    this.addTexts(schema.grammarForms, { grammarId: id }, forms)
    meanings.forEach((meaning, position) => {
      const note = meaning.info?.join("; ")
      this.addMeaning(meaning, { grammarId: id, position, note })
    })
  }

  private addWord(text: string, word: DatasetWord): void {
    this.add(schema.words, {
      id: word.id,
      text,
      position: this.wordIds.size,
    })
    this.wordIds.set(text, word.id)
    const year = findWordYear(this.kanji, text)
    this.hasAllCoreWords ||= !word.readings.some(isCoreReading)
    word.readings.forEach((reading, readingPosition) => {
      const id = Number(reading.jmdict_id)
      const isCore = isCoreReading(reading)
      const levels = [findJLPTLevel(reading.level.jlpt), year].flatMap(
        (level) => level ?? [],
      )
      this.add(schema.wordReadings, {
        id,
        wordId: word.id,
        position: readingPosition,
        isCore,
        // Looks at the main meaning, since a rare one may be written differently.
        isUsuallyKana: reading.meanings[0].misc?.includes("uk") ?? false,
      })
      this.addTexts(
        schema.readingSpellings,
        { readingId: id },
        reading.spellings,
      )
      this.addReadingParts(id, reading)
      const shownKanji = findShownKanji(reading, this.kanji)
      if (isCore) {
        shownKanji.forEach((literal) => this.shownKanji.add(literal))
        this.addReadingLevels(id, levels)
      } else if (shownKanji.length > 0) {
        const rare = this.rareReadings.get(text) ?? []
        rare.push({ id, shownKanji, levels })
        this.rareReadings.set(text, rare)
      }
    })
  }

  private addReadingParts(readingId: number, reading: DatasetReading): void {
    const { kana, furigana = [], meanings } = reading
    this.addTexts(
      schema.readingKana,
      { readingId },
      kana.map(({ text }) => text),
    )
    furigana.forEach(({ t, r }, position) =>
      this.add(schema.readingFurigana, {
        readingId,
        position,
        text: t,
        kana: r ?? null,
      }),
    )
    meanings.forEach((meaning, position) =>
      this.addMeaning(meaning, { readingId, position }),
    )
  }

  private addMeaning(meaning: DatasetMeaning, details: Row): void {
    const { id, gloss, examples = [] } = meaning
    this.add(schema.meanings, { id, ...details })
    this.addTranslations(schema.meaningGlosses, { meaningId: id }, gloss)
    examples.forEach((exampleId, position) => {
      const uses = this.exampleUses.get(exampleId) ?? []
      uses.push({ meaningId: id, position })
      this.exampleUses.set(exampleId, uses)
    })
  }

  private addReadingLevels(readingId: number, levels: Level[]): void {
    for (const level of levels) {
      this.add(schema.readingLevels, { level, readingId })
    }
  }

  private addExample(id: number, example: DatasetExample): void {
    const { ja, ...translations } = example
    this.add(schema.examples, { id, text: ja })
    this.exampleUses.get(id)?.forEach((use) => {
      this.add(schema.meaningExamples, { ...use, exampleId: id })
    })
    for (const [language, text] of Object.entries(translations)) {
      // Skips the readings, which are no translation.
      if (typeof text === "string") {
        this.add(schema.exampleTranslations, { exampleId: id, language, text })
      }
    }
  }
}
