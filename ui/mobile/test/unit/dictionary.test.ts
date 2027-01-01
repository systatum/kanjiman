import fs from "node:fs"
import { Decompress } from "fzstd"
import { DictionaryStage } from "@constants/dictionary"
import { Level, LevelSystem } from "@constants/levels"
import { RegistryKey } from "@constants/registry"
import {
  DATASET_VERSION,
  type DatasetKanji,
  type DatasetReading,
  type DatasetWord,
} from "@db/dictionary/dataset"

const DATASET_FILE = "../../data/dist/kanjiman.json.zst"
// Cuts through characters and entries, as the pieces of the real file do.
const PIECE_SIZE = 7

let mockPieces: Uint8Array[] = []

async function* mockReadDataset() {
  for (const [index, bytes] of mockPieces.entries()) {
    yield { bytes, progress: (index + 1) / mockPieces.length }
  }
}

jest.mock("@services/dataset", () => ({ readDataset: mockReadDataset }))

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
  } = {},
): DatasetKanji {
  const { readings = [], words = [], meanings = [], ...level } = options
  return {
    id: literal.charCodeAt(0),
    on: readings,
    kun: [],
    stroke_count: 2,
    level,
    words,
    meanings: { en: meanings },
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

const dataset = {
  meta: { languages: ["en"], sources: { example: { version: "1" } } },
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
    此: createKanji("此"),
    二: createKanji("二", { jlpt: "N5", grade: 1 }),
    十: createKanji("十", { jlpt: "N5", grade: 1 }),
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
    1: { ja: "市場は休みだ。", en: "The market is closed." },
    2: { ja: "市場へ行く。", en: "I go to the market." },
  },
}

function cutIntoPieces(content: object): Uint8Array[] {
  const bytes = Buffer.from(JSON.stringify(content))
  const count = Math.ceil(bytes.length / PIECE_SIZE)
  return Array.from({ length: count }, (_, index) =>
    bytes.subarray(index * PIECE_SIZE, (index + 1) * PIECE_SIZE),
  )
}

/** Starts the app on a phone without a database. */
async function installApp(): Promise<typeof import("@db/repo")> {
  jest.resetModules()
  const app = require("@db/repo")
  await app.runMigrations()
  return app
}

describe("prepareDictionary", () => {
  let app: typeof import("@db/repo")

  async function findKanji(level: Level) {
    const kanji = await app.repo.kanji.findByLevel(level)
    return kanji.map(({ literal }) => literal)
  }

  async function findReadings(level: Level) {
    const words = await app.repo.words.findByLevel(level)
    return words.map(({ kana }) => kana)
  }

  async function findWord(name: string) {
    const word = await app.repo.words.findById(createId(`word ${name}`))
    return word!
  }

  async function markStage(
    stage: DictionaryStage,
    version: string = DATASET_VERSION,
  ) {
    await app.repo.registry.set(RegistryKey.DICT_STAGE, { stage, version })
  }

  beforeAll(async () => {
    mockPieces = cutIntoPieces(dataset)
    app = await installApp()
    await app.prepareDictionary(() => {})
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
    expect(await findReadings(Level.JLPT_N3)).toEqual(["いちば", "にじゅう"])
    expect(await findReadings(Level.JLPT_N1)).toContain("しじょう")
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
      { id: 2, text: "市場へ行く。", translation: "I go to the market." },
      { id: 1, text: "市場は休みだ。", translation: "The market is closed." },
    ])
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

  it("prepares nothing on the next launch", async () => {
    const onProgress = jest.fn()

    await app.prepareDictionary(onProgress)

    expect(onProgress).not.toHaveBeenCalled()
  })

  it("skips the rows that an interrupted launch has added", async () => {
    // Forgets only that the dictionary is complete, as if the last step never ran.
    await markStage(DictionaryStage.STARTED)
    const readings = await findReadings(Level.JLPT_N1)

    await app.prepareDictionary(() => {})

    expect(await findReadings(Level.JLPT_N1)).toEqual(readings)
  })

  it("does not call an incomplete dataset finished", async () => {
    app = await installApp()
    const pieces = cutIntoPieces(dataset)
    mockPieces = pieces.slice(0, pieces.length / 3)

    await expect(app.prepareDictionary(() => {})).rejects.toThrow()

    const { stage } = await app.repo.registry.get(RegistryKey.DICT_STAGE)
    expect(stage).toBe(DictionaryStage.STARTED)
  })

  it("replaces the words when the app brings a new dataset", async () => {
    app = await installApp()
    const fewerWords = { ...dataset.words }
    delete fewerWords.カメラ
    mockPieces = cutIntoPieces(dataset)
    await app.prepareDictionary(() => {})
    await markStage(DictionaryStage.COMPLETE, "older")

    mockPieces = cutIntoPieces({ ...dataset, words: fewerWords })
    await app.prepareDictionary(() => {})

    expect(await findReadings(Level.JLPT_N5)).toEqual(["これ"])
  })

  it("knows the version of the bundled dataset", () => {
    let start = ""
    const decompressor = new Decompress((bytes) => {
      start ||= Buffer.from(bytes.subarray(0, 200)).toString()
    })
    decompressor.push(fs.readFileSync(DATASET_FILE).subarray(0, 300_000))

    expect(start).toContain(`"generated_at":"${DATASET_VERSION}"`)
  })
})
