import { DictionaryStage } from "@constants/dictionary"
import { Level, LevelSystem } from "@constants/levels"
import { RegistryKey } from "@constants/registry"
import type {
  DatasetKanji,
  DatasetReading,
  DatasetWord,
} from "@db/dictionary/dataset"
import { version as APP_VERSION } from "../../app.json"

// Cuts through characters and entries, as the pieces of the real file do.
const PIECE_SIZE = 7

let mockPieces: Uint8Array[] = []

async function* mockReadDataset() {
  for (const [index, bytes] of mockPieces.entries()) {
    yield { bytes, progress: (index + 1) / mockPieces.length }
  }
}

jest.mock("@services/dataset", () => ({
  readDataset: mockReadDataset,
  readDatasetStart: async () => new Uint8Array(Buffer.concat(mockPieces)),
}))

const ids = new Map<string, number>()

/** Gives each name its own number, and the same one every time. */
function createId(name: string): number {
  if (!ids.has(name)) {
    ids.set(name, ids.size + 1)
  }
  return ids.get(name) as number
}

function createKanji(
  literal: string,
  options: {
    readings?: string[]
    words?: string[]
    meanings?: string[]
    jlpt?: string
    grade?: number
    strokes?: string[]
    parts?: string[]
    phonetic?: DatasetKanji["phonetic"]
  } = {},
): DatasetKanji {
  const { readings = [], words = [], meanings = [], jlpt, grade } = options
  const { strokes, parts, phonetic } = options
  return {
    id: literal.charCodeAt(0),
    on: readings,
    kun: [],
    stroke_count: 2,
    level: { jlpt, grade },
    words,
    meanings: { en: meanings },
    strokes,
    parts,
    phonetic,
  }
}

function createReading(
  kana: string,
  jlpt: string,
  options: Partial<DatasetReading> & {
    glosses?: string[]
    misc?: string[]
    examples?: number[]
  } = {},
): DatasetReading {
  const { glosses = ["gloss"], misc = [], examples = [], ...rest } = options
  return {
    jmdict_id: String(createId(`reading ${kana}`)),
    spellings: [],
    kana: [{ text: kana }],
    furigana: [],
    common: true,
    level: { jlpt },
    meanings: [
      {
        id: createId(`meaning ${kana}`),
        gloss: { en: glosses },
        misc,
        examples,
      },
    ],
    ...rest,
  }
}

function createWords(
  readingsByText: Record<string, DatasetReading[]>,
): Record<string, DatasetWord> {
  const words = Object.entries(readingsByText).map(([text, readings]) => [
    text,
    { id: createId(`word ${text}`), readings },
  ])
  return Object.fromEntries(words)
}

const rare = { common: false }

const clearFamily = {
  component: "青",
  reading: "セイ",
  family: ["青", "晴", "請"],
}

const dataset = {
  meta: {
    version: "20270102.1",
    compatibleApps: ["20260101.1", APP_VERSION],
    sources: { example: { version: "1" } },
  },
  kanji: {
    人: createKanji("人", { jlpt: "N5", grade: 1 }),
    市: createKanji("市", { jlpt: "N3", grade: 2 }),
    場: createKanji("場", { jlpt: "N3", grade: 2 }),
    学: createKanji("学", {
      readings: ["ガク"],
      words: ["学舎", "学会"],
      meanings: ["study", "learning"],
      jlpt: "N5",
    }),
    込: createKanji("込", { jlpt: "N3", grade: 448 }),
    嘘: createKanji("嘘"),
    私: createKanji("私", { words: ["囁く", "私立"] }),
    惇: createKanji("惇", { words: ["敦朴"] }),
    此: createKanji("此"),
    二: createKanji("二", { jlpt: "N5", grade: 1 }),
    十: createKanji("十", { jlpt: "N5", grade: 1 }),
    日: createKanji("日", {
      parts: ["日"],
      meanings: ["day", "sun"],
    }),
    時: createKanji("時", {
      parts: ["日", "寺"],
      words: ["時", "時間"],
      meanings: ["time"],
    }),
    間: createKanji("間", {
      parts: ["門", "日"],
      words: ["間", "時間"],
      meanings: ["interval"],
    }),
    青: createKanji("青", {
      parts: ["青", "龶", "月"],
      phonetic: clearFamily,
    }),
    晴: createKanji("晴", {
      parts: ["日", "青", "龶", "月", "CDP-8BC4"],
      strokes: ["M1", "M2", "M3"],
      phonetic: clearFamily,
      words: ["晴れ", "晴天"],
    }),
    請: createKanji("請", {
      phonetic: clearFamily,
      words: ["請ける"],
    }),
  },
  grammar: {
    "〜なら": {
      id: 1009470,
      forms: ["なら"],
      level: { jlpt: "N4" },
      meanings: [
        {
          id: createId("meaning なら"),
          gloss: { en: ["if", "in case", "provided"] },
          info: ["hypothetical form of だ", "sometimes a particle"],
          examples: [3],
        },
        { id: createId("meaning なら 2"), gloss: { en: ["as for"] } },
      ],
    },
    "〜は": {
      id: 2028920,
      forms: ["は"],
      level: { jlpt: "N5" },
      meanings: [
        {
          id: createId("meaning は"),
          gloss: { en: ["indicates the topic"] },
          examples: [1],
        },
      ],
    },
    "〜に依る": {
      id: 1009660,
      forms: ["に依る", "による"],
      level: { jlpt: "N4" },
      meanings: [{ id: createId("meaning による"), gloss: { en: ["by"] } }],
    },
  },
  words: createWords({
    市場: [
      createReading("いちば", "N3", {
        glosses: ["market", "marketplace"],
        examples: [2, 1],
      }),
      createReading("しじょう", "N1", { glosses: ["exchange"] }),
    ],
    此れ: [createReading("これ", "N5", { misc: ["uk"] })],
    お嘘: [createReading("おうそ", "N2", rare)],
    人込: [createReading("ひとごみ", "N1")],
    市人: [createReading("いちびと", "N1", rare)],
    カメラ: [createReading("カメラ", "N5")],
    二十: [createReading("にじゅう", "N3", { spellings: ["廿", "２０"] })],
    囁く: [createReading("ささやく", "N4", { spellings: ["私語く"] })],
    私立: [
      createReading("しりつ", "N4", {
        furigana: [
          { t: "私", r: "し" },
          { t: "立", r: "りつ" },
        ],
      }),
    ],
    敦朴: [createReading("とんぼく", "N4", { spellings: ["惇朴"] })],
    時: [
      createReading("とき", "N4", {
        kana: [{ text: "とき" }, { text: "トキ" }],
      }),
    ],
    間: [createReading("あいだ", "N4")],
    時間: [
      createReading("じかん", "N4", { glosses: ["time", "hour", "period"] }),
    ],
    晴れ: [
      createReading("はれ", "N4", {
        furigana: [{ t: "晴", r: "は" }, { t: "れ" }],
      }),
    ],
    晴天: [
      createReading("せいてん", "N4", {
        furigana: [
          { t: "晴", r: "せい" },
          { t: "天", r: "てん" },
        ],
      }),
    ],
    請ける: [createReading("うける", "N1")],
    学舎: [
      createReading("まなびや", "N1", {
        ...rare,
        furigana: [
          { t: "学", r: "まなび" },
          { t: "舎", r: "や" },
        ],
      }),
    ],
    学会: [
      createReading("がっかい", "N1", {
        ...rare,
        furigana: [
          { t: "学", r: "がっ" },
          { t: "会", r: "かい" },
        ],
      }),
    ],
  }),
  examples: {
    1: {
      ja: [["市", "いち"], ["場", "ば"], ["は"], ["休", "やす"], ["みだ。"]],
      translation: { en: "The market is closed." },
    },
    2: { ja: [["市場へ行く。"]], translation: { en: "I go to the market." } },
    3: {
      ja: [["雨なら行かない。"]],
      translation: { en: "I will not go if it rains." },
    },
  },
}

function cutIntoPieces(content: object): Uint8Array[] {
  const bytes = Buffer.from(JSON.stringify(content))
  const count = Math.ceil(bytes.length / PIECE_SIZE)
  return Array.from({ length: count }, (_, index) =>
    bytes.subarray(index * PIECE_SIZE, (index + 1) * PIECE_SIZE),
  )
}

/** Creates a later dataset without カメラ, for the given versions of the app. */
function createNextDataset(compatibleApps: string[]): object {
  const words = { ...dataset.words }
  delete words.カメラ
  const meta = { version: "20270103.1", compatibleApps }
  return { ...dataset, meta, words }
}

/** Starts the app on a phone without a database. */
async function installApp(): Promise<typeof import("@db/repo")> {
  jest.resetModules()
  const app = require("@db/repo")
  await app.openLearnerData()
  return app
}

/** Returns what the dictionary of the app that was installed last remembers. */
function getRegistry(): typeof import("@db/repo/RegistryRepo").dictionaryRegistry {
  return require("@db/repo/RegistryRepo").dictionaryRegistry
}

function getFile(): typeof import("@db/driver").dictionaryFile {
  return require("@db/driver").dictionaryFile
}

/** Waits for the whole dictionary, including what the app adds in the background. */
function fillCompletely(app: typeof import("@db/repo")): Promise<void> {
  return new Promise((resolve, reject) => {
    app
      .prepareDictionary({ onProgress: () => {}, onComplete: resolve })
      .catch(reject)
  })
}

describe("prepareDictionary", () => {
  let app: typeof import("@db/repo")

  async function findKanji(level: Level) {
    const kanji = await app.repo.kanji.findByLevel(level)
    return kanji.map(({ literal }) => literal)
  }

  async function findReadings(level: Level) {
    const words = await app.repo.words.findByLevel(level)
    return words.map(({ kana }) => kana[0])
  }

  async function findWord(name: string) {
    const word = await app.repo.words.findById(createId(`word ${name}`))
    return word!
  }

  /** Changes the stage, and the version too if one is given. */
  async function markStage(stage: DictionaryStage, version?: string) {
    const registry = getRegistry()
    const saved = await registry.get(RegistryKey.DICT_STAGE)
    await registry.set(RegistryKey.DICT_STAGE, {
      stage,
      version: version ?? saved.version,
    })
  }

  beforeAll(async () => {
    mockPieces = cutIntoPieces(dataset)
    app = await installApp()
    await fillCompletely(app)
  })

  it("lists the kanji of a level in the order of the dataset", async () => {
    expect(await findKanji(Level.JLPT_N3)).toEqual(["市", "場", "込"])
    expect(await findKanji(Level.SCHOOL_1)).toEqual(["人", "二", "十"])
  })

  it("puts a kanji of junior high into the level of those years", async () => {
    expect(await findKanji(Level.SCHOOL_7_TO_9)).toEqual(["込"])
  })

  it("lists the levels of a system with their most common kanji", async () => {
    const levels = await app.repo.levels.findBySystem(LevelSystem.JLPT)

    expect(levels.map(({ name }) => name)).toEqual([
      "N5",
      "N4",
      "N3",
      "N2",
      "N1",
    ])
    expect(levels[2]).toEqual({
      level: Level.JLPT_N3,
      name: "N3",
      title: "JLPT N3",
      kanjiCount: 3,
      sampleKanji: "市場込",
    })
  })

  it("gives each reading of a word its own JLPT level", async () => {
    const readings = await app.repo.words.findReadings([
      createId("reading いちば"),
      createId("reading しじょう"),
    ])

    expect(readings.map(({ level }) => level.jlpt)).toEqual(["N3", "N1"])
  })

  it("lists a word in each level with its readings of that level", async () => {
    const findListed = async (level: Level) => {
      const words = await app.repo.words.findByLevel(level)
      return words.find(({ text }) => text === "市場")
    }

    expect(await findListed(Level.JLPT_N3)).toMatchObject({
      kana: ["いちば"],
      gloss: "market, marketplace",
    })
    expect(await findListed(Level.JLPT_N1)).toMatchObject({
      kana: ["しじょう"],
      gloss: "exchange",
    })
    expect(await findListed(Level.SCHOOL_2)).toMatchObject({
      kana: ["いちば", "しじょう"],
    })
  })

  it("tells all levels of a reading", async () => {
    const { readings } = await findWord("市場")

    expect(readings[1].levels.sort()).toEqual([Level.JLPT_N1, Level.SCHOOL_2])
  })

  it("lists a reading in both scripts only once", async () => {
    const words = await app.repo.words.findByLevel(Level.JLPT_N4)

    expect(words.find(({ text }) => text === "時")?.kana).toEqual(["とき"])
  })

  it("takes the school year of a word from its hardest kanji", async () => {
    expect(await findReadings(Level.SCHOOL_2)).toEqual(["いちば"])
    expect(await findReadings(Level.SCHOOL_7_TO_9)).toEqual(["ひとごみ"])
  })

  it("leaves rare words out of the levels, but not listed ones", async () => {
    expect(await findReadings(Level.JLPT_N1)).not.toContain("いちびと")
    expect(await findReadings(Level.JLPT_N2)).toEqual(["おうそ"])
  })

  it("adds the first word that shows how an uncovered kanji is read", async () => {
    expect(await findReadings(Level.JLPT_N1)).toContain("がっかい")
    expect(await findReadings(Level.JLPT_N1)).not.toContain("まなびや")
  })

  it("marks a word that is usually written in kana", async () => {
    expect((await findWord("此れ")).readings[0].isUsuallyKana).toBe(true)
    expect((await findWord("人込")).readings[0].isUsuallyKana).toBe(false)
  })

  it("keeps the other spellings of a word in order", async () => {
    const word = await findWord("二十")

    expect(word.text).toBe("二十")
    expect(word.readings[0].spellings).toEqual(["廿", "２０"])
  })

  it("stores the glosses and examples of a meaning in order", async () => {
    const meaning = await app.repo.examples.findByMeaning(
      createId("meaning いちば"),
    )

    expect(meaning?.glosses).toEqual(["market", "marketplace"])
    expect(meaning?.examples).toEqual([
      {
        id: 2,
        furigana: [["市場へ行く。"]],
        translation: "I go to the market.",
      },
      {
        id: 1,
        furigana: [
          ["市", "いち"],
          ["場", "ば"],
          ["は"],
          ["休", "やす"],
          ["みだ。"],
        ],
        translation: "The market is closed.",
      },
    ])
  })

  it("lists the grammar of a level with its main meaning and use", async () => {
    expect(await app.repo.grammar.findByLevel(Level.JLPT_N4)).toEqual([
      {
        id: 1009470,
        pattern: "〜なら",
        gloss: "if, in case",
        note: "hypothetical form of だ; sometimes a particle",
      },
      {
        id: 1009660,
        pattern: "〜に依る",
        gloss: "by",
      },
    ])
  })

  it("finds grammar with all of its meanings and its first examples", async () => {
    const grammar = await app.repo.grammar.findById(1009470)

    expect(grammar).toMatchObject({ pattern: "〜なら", forms: ["なら"] })
    expect(grammar?.meanings.map(({ glosses }) => glosses[0])).toEqual([
      "if",
      "as for",
    ])
    expect(grammar?.meanings[0].example?.furigana).toEqual([
      ["雨なら行かない。"],
    ])
  })

  it("tells how to read grammar only if it has kanji", async () => {
    const withKanji = await app.repo.grammar.findById(1009660)
    const withoutKanji = await app.repo.grammar.findById(1009470)

    expect(withKanji?.kana).toBe("による")
    expect(withoutKanji?.kana).toBeUndefined()
  })

  it("does not mark a single kana, since most sentences have it in words", async () => {
    const grammar = await app.repo.grammar.findById(2028920)

    expect(grammar?.forms).toEqual([])
  })

  it("tells the place of grammar in its level", async () => {
    const place = await app.repo.grammar.findPlace(1009470, Level.JLPT_N4)

    expect(place).toMatchObject({
      position: 1,
      total: 2,
      nextId: 1009660,
    })
  })

  it("finds the examples of a meaning of grammar", async () => {
    const id = createId("meaning なら")
    const meaning = await app.repo.examples.findByMeaning(id)

    expect(meaning).toMatchObject({ word: "〜なら", kana: [] })
    expect(meaning?.examples.map(({ furigana }) => furigana)).toEqual([
      [["雨なら行かない。"]],
    ])
  })

  it("refuses a meaning that belongs to a word and to grammar", async () => {
    const readingId = createId("reading いちば")
    const add = getFile().executeTogether([
      [
        `INSERT INTO meanings (id, reading_id, grammar_id, position)
          VALUES (-1, ${readingId}, 1009470, 9)`,
      ],
    ])

    await expect(add).rejects.toThrow(/check/i)
  })

  it("refuses a row that belongs to nothing", async () => {
    const { dictionaryFile } = require("@db/driver")
    const add = dictionaryFile.executeTogether([
      ["INSERT INTO meanings (id, reading_id, position) VALUES (-1, -1, 0)"],
    ])

    await expect(add).rejects.toThrow(/foreign key/i)
  })

  it("takes the readings of an example for no translation", async () => {
    const { db } = require("@db/driver")
    const schema = require("@db/schema/dictionary")
    const rows = await db.select().from(schema.exampleTranslations)
    const languages = rows.map(({ language }: { language: string }) => language)

    expect(new Set(languages)).toEqual(new Set(["en"]))
  })

  it("stores the meanings of a kanji in order", async () => {
    const kanji = await app.repo.kanji.findById("学".charCodeAt(0))

    expect(kanji?.meanings).toEqual(["study", "learning"])
  })

  it("groups the words of a kanji by its reading in them", async () => {
    const groups = await app.repo.kanji.findWordGroups("学".charCodeAt(0))

    expect(groups).toEqual([
      {
        sound: "がっ",
        words: [{ readingId: createId("reading がっかい"), word: "学会" }],
      },
    ])
  })

  it("leaves out words with the kanji only in another spelling", async () => {
    const groups = await app.repo.kanji.findWordGroups("私".charCodeAt(0))

    expect(groups.map(({ sound }) => sound)).toEqual(["し"])
    expect(groups[0].words.map(({ word }) => word)).toEqual(["私立"])
  })

  it("shows such words for a kanji without any others", async () => {
    const groups = await app.repo.kanji.findWordGroups("惇".charCodeAt(0))

    expect(groups[0].words.map(({ word }) => word)).toEqual(["敦朴"])
  })

  it("lists the strokes of a kanji in the order of writing", async () => {
    const strokes = await app.repo.kanji.findStrokes("晴".charCodeAt(0))

    expect(strokes).toEqual(["M1", "M2", "M3"])
  })

  it("lists only the parts that are not inside another part", async () => {
    const parts = await app.repo.kanji.findParts("晴".charCodeAt(0))

    expect(parts.map(({ literal }) => literal)).toEqual(["日", "青"])
    expect(parts[0].meanings).toEqual(["day", "sun"])
  })

  it("lists a part that is no kanji without an ID", async () => {
    const parts = await app.repo.kanji.findParts("青".charCodeAt(0))

    expect(parts[0]).toEqual({ literal: "龶", meanings: [] })
  })

  it("treats a kanji that cannot be taken apart as its own part", async () => {
    const parts = await app.repo.kanji.findParts("日".charCodeAt(0))

    expect(parts.map(({ literal }) => literal)).toEqual(["日"])
  })

  it("finds other kanji with a part, up to the limit", async () => {
    const kanji = await app.repo.kanji.findByPart("日", {
      without: "晴".charCodeAt(0),
      limit: 2,
    })

    expect(kanji).toEqual([
      {
        id: "時".charCodeAt(0),
        literal: "時",
        meaning: "time",
      },
      {
        id: "間".charCodeAt(0),
        literal: "間",
        meaning: "interval",
      },
    ])
  })

  it("prefers a word that is made with several of the kanji", async () => {
    const kanjiIds = ["時", "間"].map((literal) => literal.charCodeAt(0))
    const words = await app.repo.words.findMadeWith(kanjiIds)

    expect(words).toEqual([
      {
        readingId: createId("reading じかん"),
        wordId: createId("word 時間"),
        text: "時間",
        kana: "じかん",
        glosses: ["time", "hour"],
      },
    ])
  })

  it("finds the other kanji of a sound family in order", async () => {
    const family = await app.repo.kanji.findSoundFamily("晴".charCodeAt(0))

    expect(family).toMatchObject({ component: "青", sound: "セイ" })
    expect(family?.members.map(({ literal }) => literal)).toEqual(["青", "請"])
  })

  it("finds no sound family for a kanji without one", async () => {
    const family = await app.repo.kanji.findSoundFamily("日".charCodeAt(0))

    expect(family).toBeUndefined()
  })

  it("shows a kanji in a word with the sound, or else in any word", async () => {
    const kanjiIds = ["晴", "請", "日"].map((literal) => literal.charCodeAt(0))
    const words = await app.repo.words.findWithSound(kanjiIds, "セイ")

    expect(words.get(kanjiIds[0])?.text).toBe("晴天")
    expect(words.get(kanjiIds[1])?.text).toBe("請ける")
    expect(words.has(kanjiIds[2])).toBe(false)
  })

  it("prepares nothing on the next launch", async () => {
    const onProgress = jest.fn()

    await app.prepareDictionary({ onProgress, onComplete: () => {} })

    expect(onProgress).not.toHaveBeenCalled()
  })

  it("skips the rows that an interrupted launch has added", async () => {
    // Forgets only that the dictionary is complete, as if the last step never ran.
    await markStage(DictionaryStage.STARTED)
    const readings = await findReadings(Level.JLPT_N1)

    await fillCompletely(app)

    expect(await findReadings(Level.JLPT_N1)).toEqual(readings)
  })

  it("opens the app once the words of the levels are there", async () => {
    app = await installApp()
    const { words } = dataset
    const rareWord = createReading("まれ", "N1", rare)
    mockPieces = cutIntoPieces({
      ...dataset,
      words: {
        学び: words.時間,
        市場: words.市場,
        稀: createWords({ 稀: [rareWord] }).稀,
        ...words,
      },
    })
    const onComplete = jest.fn()

    await app.prepareDictionary({ onProgress: () => {}, onComplete })

    expect(onComplete).not.toHaveBeenCalled()
    expect(await findReadings(Level.JLPT_N3)).toEqual(["いちば"])
    const { stage } = await getRegistry().get(RegistryKey.DICT_STAGE)
    expect(stage).toBe(DictionaryStage.CORE_READY)
    const market = (await findWord("市場")).readings[0].meanings[0]
    expect(market.glosses).toEqual(["market", "marketplace"])
    expect(market.example).toBeUndefined()
    await new Promise<void>((resolve) => onComplete.mockImplementation(resolve))
    expect(await findReadings(Level.JLPT_N5)).toContain("カメラ")
  })

  it("pauses in the background while a screen is reading", async () => {
    await markStage(DictionaryStage.CORE_READY)
    const onComplete = jest.fn()
    await app.prepareDictionary({ onProgress: () => {}, onComplete })

    for (let count = 0; count < 10; count += 1) {
      await findReadings(Level.JLPT_N5)
      await new Promise((resolve) => setTimeout(resolve, 50))
    }

    expect(onComplete).not.toHaveBeenCalled()
    await new Promise<void>((resolve) => onComplete.mockImplementation(resolve))
  })

  it("opens at once when only the rare words are missing", async () => {
    await markStage(DictionaryStage.CORE_READY)
    const onProgress = jest.fn()
    const onComplete = jest.fn()

    await app.prepareDictionary({ onProgress, onComplete })

    expect(onProgress).not.toHaveBeenCalled()
    expect(onComplete).not.toHaveBeenCalled()
    await new Promise<void>((resolve) => onComplete.mockImplementation(resolve))
  })

  it("does not call an incomplete dataset finished", async () => {
    app = await installApp()
    const pieces = cutIntoPieces(dataset)
    mockPieces = pieces.slice(0, pieces.length / 3)

    await expect(
      app.prepareDictionary({ onProgress: () => {}, onComplete: () => {} }),
    ).rejects.toThrow()

    const { stage } = await getRegistry().get(RegistryKey.DICT_STAGE)
    expect(stage).toBe(DictionaryStage.STARTED)
  })

  it("replaces the words when the app brings a new dataset", async () => {
    app = await installApp()
    const fewerWords = { ...dataset.words }
    delete fewerWords.カメラ
    mockPieces = cutIntoPieces(dataset)
    await fillCompletely(app)
    await markStage(DictionaryStage.COMPLETE, "older")

    mockPieces = cutIntoPieces({ ...dataset, words: fewerWords })
    await fillCompletely(app)

    expect(await findReadings(Level.JLPT_N5)).toEqual(["これ"])
  })

  it("refills a dictionary that does not open, and keeps the chosen level", async () => {
    app = await installApp()
    mockPieces = cutIntoPieces(dataset)
    await fillCompletely(app)
    await app.repo.registry.set(RegistryKey.ACTIVE_LEVEL, Level.JLPT_N1)
    await getFile().connection.execute("DROP TABLE registry")
    const reportDamage = jest.fn()
    app.onDictionaryDamage(reportDamage)

    await fillCompletely(app)

    expect(await findReadings(Level.JLPT_N5)).toContain("カメラ")
    const level = await app.repo.registry.get(RegistryKey.ACTIVE_LEVEL)
    expect(level).toBe(Level.JLPT_N1)
    expect(reportDamage).not.toHaveBeenCalled()
  })

  it("reports damage once that a screen finds, and repairs it", async () => {
    const reportDamage = jest.fn()
    app.onDictionaryDamage(reportDamage)
    const { connection } = getFile()
    // Loses the table as damage would, since SQLite refuses to drop one in use.
    connection.executeSync("PRAGMA foreign_keys = OFF")
    await connection.execute("DROP TABLE kanji")
    await expect(findKanji(Level.JLPT_N5)).rejects.toThrow()
    await expect(findKanji(Level.JLPT_N5)).rejects.toThrow()
    expect(reportDamage).toHaveBeenCalledTimes(1)

    await new Promise<void>((resolve, reject) => {
      app
        .repairDictionary({ onProgress: () => {}, onComplete: resolve })
        .catch(reject)
    })

    expect(await findKanji(Level.JLPT_N5)).toContain("人")
  })

  it("keeps the dictionary when the disk is full", async () => {
    const file = getFile()
    const { generation } = file
    jest
      .spyOn(file.connection, "executeBatch")
      .mockRejectedValue(new Error("database or disk is full"))
    await markStage(DictionaryStage.COMPLETE, "older")

    await expect(fillCompletely(app)).rejects.toThrow("full")

    expect(file.generation).toBe(generation)
  })

  it("completes the dictionary when a repair interrupts the filling", async () => {
    app = await installApp()
    mockPieces = cutIntoPieces(dataset)
    const onProgress = () => {}
    const onInterrupted = jest.fn()
    await app.prepareDictionary({ onProgress, onComplete: onInterrupted })

    await new Promise<void>((resolve, reject) => {
      app.repairDictionary({ onProgress, onComplete: resolve }).catch(reject)
    })

    expect(await findReadings(Level.JLPT_N5)).toContain("カメラ")
    expect(onInterrupted).not.toHaveBeenCalled()
  })

  it("remembers the version that the dataset gives itself", async () => {
    app = await installApp()
    mockPieces = cutIntoPieces(dataset)
    await fillCompletely(app)

    const { version } = await getRegistry().get(RegistryKey.DICT_STAGE)
    expect(version.startsWith("20270102.1/")).toBe(true)
  })

  it("fills the dictionary again when the dataset has another version", async () => {
    app = await installApp()
    mockPieces = cutIntoPieces(dataset)
    await fillCompletely(app)
    mockPieces = cutIntoPieces(createNextDataset([APP_VERSION]))

    await fillCompletely(app)

    expect(await findReadings(Level.JLPT_N5)).toEqual(["これ"])
  })

  it("keeps the dictionary when the dataset does not support this app", async () => {
    app = await installApp()
    mockPieces = cutIntoPieces(dataset)
    await fillCompletely(app)
    mockPieces = cutIntoPieces(createNextDataset(["20990101.1"]))

    await app.prepareDictionary({ onProgress: () => {}, onComplete: () => {} })

    expect(await findReadings(Level.JLPT_N5)).toContain("カメラ")
    const { version } = await getRegistry().get(RegistryKey.DICT_STAGE)
    expect(version.startsWith("20270102.1/")).toBe(true)
  })

  it("does not fill an empty dictionary with a dataset for other apps", async () => {
    app = await installApp()
    mockPieces = cutIntoPieces(createNextDataset(["20990101.1"]))

    await expect(fillCompletely(app)).rejects.toThrow("does not support")

    expect(await findReadings(Level.JLPT_N5)).toEqual([])
  })
})
