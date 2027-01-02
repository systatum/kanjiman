import { relations, sql } from "drizzle-orm"
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  unique,
} from "drizzle-orm/sqlite-core"
import type { Level } from "@constants/levels"
import type { SentencePiece } from "@constants/records/ExampleRecord"

// Holds only what the app can fill again from the bundled dataset.

/** Holds the stage of the dictionary, which is lost and restored with its rows. */
export { registry } from "./registry"

// The tables below hold the dataset. Each list keeps its order in a position.

export const kanji = sqliteTable("kanji", {
  id: integer().primaryKey(),
  literal: text().notNull().unique(),
  position: integer().notNull().unique(),
  strokeCount: integer().notNull(),
})

export const kanjiMeanings = sqliteTable(
  "kanji_meanings",
  {
    kanjiId: integer()
      .notNull()
      .references(() => kanji.id),
    language: text().notNull(),
    position: integer().notNull(),
    text: text().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.kanjiId, table.language, table.position] }),
  ],
)

export const kanjiStrokes = sqliteTable(
  "kanji_strokes",
  {
    kanjiId: integer()
      .notNull()
      .references(() => kanji.id),
    position: integer().notNull(),
    /** Draws the stroke as an SVG path on a canvas of 109 by 109. */
    path: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.kanjiId, table.position] })],
)

export const kanjiParts = sqliteTable(
  "kanji_parts",
  {
    kanjiId: integer()
      .notNull()
      .references(() => kanji.id),
    position: integer().notNull(),
    /** Holds the shape itself, since some parts are no kanji, such as 龶. */
    text: text().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.kanjiId, table.position] }),
    index("kanji_parts_by_text").on(table.text),
  ],
)

/** Holds the parts that give their sound to other kanji, such as 生 for セイ. */
export const soundFamilies = sqliteTable("sound_families", {
  kanjiId: integer()
    .primaryKey()
    .references(() => kanji.id),
  sound: text().notNull(),
})

export const soundFamilyMembers = sqliteTable(
  "sound_family_members",
  {
    familyId: integer()
      .notNull()
      .references(() => soundFamilies.kanjiId),
    position: integer().notNull(),
    kanjiId: integer()
      .notNull()
      .references(() => kanji.id),
    /** Marks the family that Explore shows, since a kanji can be in several. */
    isMain: integer({ mode: "boolean" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.familyId, table.position] }),
    index("sound_family_members_by_kanji").on(table.kanjiId),
  ],
)

export const kanjiLevels = sqliteTable(
  "kanji_levels",
  {
    level: integer().$type<Level>().notNull(),
    kanjiId: integer()
      .notNull()
      .references(() => kanji.id),
  },
  (table) => [
    primaryKey({ columns: [table.level, table.kanjiId] }),
    index("kanji_levels_by_kanji").on(table.kanjiId),
  ],
)

export const words = sqliteTable("words", {
  id: integer().primaryKey(),
  text: text().notNull().unique(),
  position: integer().notNull().unique(),
})

export const kanjiWords = sqliteTable(
  "kanji_words",
  {
    kanjiId: integer()
      .notNull()
      .references(() => kanji.id),
    position: integer().notNull(),
    wordId: integer()
      .notNull()
      .references(() => words.id),
  },
  (table) => [
    primaryKey({ columns: [table.kanjiId, table.position] }),
    unique().on(table.wordId, table.kanjiId),
  ],
)

export const wordReadings = sqliteTable(
  "word_readings",
  {
    id: integer().primaryKey(),
    wordId: integer()
      .notNull()
      .references(() => words.id),
    position: integer().notNull(),
    /** Marks the readings that the learner must know. */
    isCore: integer({ mode: "boolean" }).notNull(),
    isUsuallyKana: integer({ mode: "boolean" }).notNull(),
  },
  (table) => [unique().on(table.wordId, table.position)],
)

export const readingKana = sqliteTable(
  "reading_kana",
  {
    readingId: integer()
      .notNull()
      .references(() => wordReadings.id),
    position: integer().notNull(),
    text: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.readingId, table.position] })],
)

export const readingSpellings = sqliteTable(
  "reading_spellings",
  {
    readingId: integer()
      .notNull()
      .references(() => wordReadings.id),
    position: integer().notNull(),
    text: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.readingId, table.position] })],
)

export const readingFurigana = sqliteTable(
  "reading_furigana",
  {
    readingId: integer()
      .notNull()
      .references(() => wordReadings.id),
    position: integer().notNull(),
    text: text().notNull(),
    /** Stays empty for a part that is kana already, such as べる in 食べる. */
    kana: text(),
  },
  (table) => [primaryKey({ columns: [table.readingId, table.position] })],
)

export const readingLevels = sqliteTable(
  "reading_levels",
  {
    level: integer().$type<Level>().notNull(),
    readingId: integer()
      .notNull()
      .references(() => wordReadings.id),
  },
  (table) => [
    primaryKey({ columns: [table.level, table.readingId] }),
    index("reading_levels_by_reading").on(table.readingId),
  ],
)

/** Holds what attaches to other words, such as 〜なら. It is in no list of words. */
export const grammar = sqliteTable(
  "grammar",
  {
    id: integer().primaryKey(),
    /** Shows where the other word goes. */
    pattern: text().notNull().unique(),
    position: integer().notNull().unique(),
    level: integer().$type<Level>().notNull(),
  },
  (table) => [index("grammar_by_level").on(table.level, table.position)],
)

/** Holds the ways to write the grammar in a sentence. */
export const grammarForms = sqliteTable(
  "grammar_forms",
  {
    grammarId: integer()
      .notNull()
      .references(() => grammar.id),
    position: integer().notNull(),
    text: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.grammarId, table.position] })],
)

/** Holds the meanings of words and grammar. Each one belongs to one of the two. */
export const meanings = sqliteTable(
  "meanings",
  {
    id: integer().primaryKey(),
    readingId: integer().references(() => wordReadings.id),
    grammarId: integer().references(() => grammar.id),
    position: integer().notNull(),
    /** Tells how to use grammar, such as after the -masu stem. Words have none. */
    note: text(),
  },
  (table) => [
    unique().on(table.readingId, table.position),
    unique().on(table.grammarId, table.position),
    check(
      "meanings_has_one_owner",
      sql`(${table.readingId} IS NULL) <> (${table.grammarId} IS NULL)`,
    ),
  ],
)

export const meaningGlosses = sqliteTable(
  "meaning_glosses",
  {
    meaningId: integer()
      .notNull()
      .references(() => meanings.id),
    language: text().notNull(),
    position: integer().notNull(),
    text: text().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.meaningId, table.language, table.position] }),
  ],
)

export const examples = sqliteTable("examples", {
  id: integer().primaryKey(),
  /** Holds the sentence in parts, since a table of them would have a million rows. */
  furigana: text({ mode: "json" }).$type<SentencePiece[]>().notNull(),
})

export const exampleTranslations = sqliteTable(
  "example_translations",
  {
    exampleId: integer()
      .notNull()
      .references(() => examples.id),
    language: text().notNull(),
    text: text().notNull(),
  },
  (table) => [primaryKey({ columns: [table.exampleId, table.language] })],
)

export const meaningExamples = sqliteTable(
  "meaning_examples",
  {
    meaningId: integer()
      .notNull()
      .references(() => meanings.id),
    position: integer().notNull(),
    exampleId: integer()
      .notNull()
      .references(() => examples.id),
  },
  (table) => [
    primaryKey({ columns: [table.meaningId, table.position] }),
    unique().on(table.meaningId, table.exampleId),
  ],
)

export const kanjiRelations = relations(kanji, ({ many }) => ({
  meanings: many(kanjiMeanings),
  levels: many(kanjiLevels),
}))

export const kanjiMeaningsRelations = relations(kanjiMeanings, ({ one }) => ({
  kanji: one(kanji, {
    fields: [kanjiMeanings.kanjiId],
    references: [kanji.id],
  }),
}))

export const kanjiLevelsRelations = relations(kanjiLevels, ({ one }) => ({
  kanji: one(kanji, {
    fields: [kanjiLevels.kanjiId],
    references: [kanji.id],
  }),
}))

export const wordsRelations = relations(words, ({ many }) => ({
  readings: many(wordReadings),
}))

export const wordReadingsRelations = relations(
  wordReadings,
  ({ one, many }) => ({
    word: one(words, {
      fields: [wordReadings.wordId],
      references: [words.id],
    }),
    kana: many(readingKana),
    spellings: many(readingSpellings),
    meanings: many(meanings),
    levels: many(readingLevels),
  }),
)

export const readingKanaRelations = relations(readingKana, ({ one }) => ({
  reading: one(wordReadings, {
    fields: [readingKana.readingId],
    references: [wordReadings.id],
  }),
}))

export const readingSpellingsRelations = relations(
  readingSpellings,
  ({ one }) => ({
    reading: one(wordReadings, {
      fields: [readingSpellings.readingId],
      references: [wordReadings.id],
    }),
  }),
)

export const readingLevelsRelations = relations(readingLevels, ({ one }) => ({
  reading: one(wordReadings, {
    fields: [readingLevels.readingId],
    references: [wordReadings.id],
  }),
}))

export const grammarRelations = relations(grammar, ({ many }) => ({
  forms: many(grammarForms),
  meanings: many(meanings),
}))

export const grammarFormsRelations = relations(grammarForms, ({ one }) => ({
  grammar: one(grammar, {
    fields: [grammarForms.grammarId],
    references: [grammar.id],
  }),
}))

export const meaningsRelations = relations(meanings, ({ one, many }) => ({
  reading: one(wordReadings, {
    fields: [meanings.readingId],
    references: [wordReadings.id],
  }),
  grammar: one(grammar, {
    fields: [meanings.grammarId],
    references: [grammar.id],
  }),
  glosses: many(meaningGlosses),
  examples: many(meaningExamples),
}))

export const meaningGlossesRelations = relations(meaningGlosses, ({ one }) => ({
  meaning: one(meanings, {
    fields: [meaningGlosses.meaningId],
    references: [meanings.id],
  }),
}))

export const meaningExamplesRelations = relations(
  meaningExamples,
  ({ one }) => ({
    meaning: one(meanings, {
      fields: [meaningExamples.meaningId],
      references: [meanings.id],
    }),
    example: one(examples, {
      fields: [meaningExamples.exampleId],
      references: [examples.id],
    }),
  }),
)

export const examplesRelations = relations(examples, ({ many }) => ({
  translations: many(exampleTranslations),
}))

export const exampleTranslationsRelations = relations(
  exampleTranslations,
  ({ one }) => ({
    example: one(examples, {
      fields: [exampleTranslations.exampleId],
      references: [examples.id],
    }),
  }),
)
