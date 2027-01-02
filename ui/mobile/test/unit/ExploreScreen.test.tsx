import { fireEvent } from "@testing-library/react-native"
import { Level } from "@constants/levels"
import { repo } from "@db/repo"
import type {
  KanjiDetails,
  KanjiPart,
  WordGroup,
} from "@constants/records/KanjiRecord"
import type { ListedReading } from "@constants/records/WordRecord"
import { flush, renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

const kanji: KanjiDetails = {
  id: 29983,
  literal: "生",
  meanings: ["life", "genuine", "birth"],
  level: {
    jlpt: "N5",
    school: "Year 1",
  },
}

function createGroup(sound: string | undefined, count: number): WordGroup {
  const words = Array.from({ length: count }, (_, index) => ({
    readingId: index + 1,
    word: `${sound ?? "特"}${index + 1}`,
  }))
  return { sound, words }
}

function createReading(id: number): ListedReading {
  return {
    id,
    wordId: id * 10,
    word: `語${id}`,
    level: { jlpt: "N4" },
    levels: [Level.JLPT_N4],
    kana: [`ご${id}`],
    spellings: [],
    isUsuallyKana: id === 2,
    meanings: [
      {
        id: id * 100,
        glosses: [`meaning ${id}`],
      },
    ],
  }
}

async function renderExplore(groups: WordGroup[]) {
  jest.mocked(repo.kanji.findWordGroups).mockResolvedValue(groups)
  return renderScreens({ name: "Explore", params: { kanjiId: kanji.id } })
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(repo.kanji.findById).mockResolvedValue(kanji)
  jest
    .mocked(repo.words.findReadings)
    .mockImplementation(async (ids) => ids.map(createReading))
})

describe("ExploreScreen", () => {
  it("shows the meanings and both levels of the kanji", async () => {
    const screen = await renderExplore([])

    expect(screen.getByText("life, genuine, birth")).toBeTruthy()
    expect(screen.getByText("JLPT N5, school year 1")).toBeTruthy()
  })

  it("shows only the level that the kanji has", async () => {
    jest.mocked(repo.kanji.findById).mockResolvedValue({
      ...kanji,
      level: { school: "Year 1" },
    })
    const screen = await renderExplore([])

    expect(screen.getByText("School year 1")).toBeTruthy()
  })

  it("opens only the first reading, with five words at first", async () => {
    const screen = await renderExplore([
      createGroup("せい", 7),
      createGroup("う", 1),
    ])

    expect(repo.words.findReadings).toHaveBeenCalledTimes(1)
    expect(repo.words.findReadings).toHaveBeenCalledWith([1, 2, 3, 4, 5])
    expect(screen.getByText("meaning 5")).toBeTruthy()
    expect(screen.getByText("Usually written in kana")).toBeTruthy()

    fireEvent.press(screen.getByText("Show more"))
    await flush()

    expect(screen.getByText("meaning 7")).toBeTruthy()
    expect(screen.queryByText("Show more")).toBeNull()
  })

  it("removes the words of a reading after closing it", async () => {
    const screen = await renderExplore([createGroup("せい", 1)])
    const header = screen.getByLabelText("せい, せい1")

    fireEvent.press(header)
    await flush()
    expect(screen.queryByText("meaning 1")).toBeNull()

    fireEvent.press(header)
    await flush()
    expect(screen.getByText("meaning 1")).toBeTruthy()
  })

  it("names the group of words that are read as a whole", async () => {
    const screen = await renderExplore([createGroup(undefined, 1)])

    expect(screen.getByText("Special readings")).toBeTruthy()
  })

  it("opens a word from its title", async () => {
    const screen = await renderExplore([createGroup("せい", 1)])

    fireEvent.press(screen.getByLabelText("語1, ご1, N4"))
    await flush()

    expect(repo.words.findById).toHaveBeenCalledWith(10)
  })

  it("hides the icons of panels without content", async () => {
    jest.mocked(repo.kanji.findStrokes).mockResolvedValueOnce(["M1"])
    const screen = await renderExplore([])

    expect(screen.getByLabelText("Stroke order")).toBeTruthy()
    expect(screen.queryByLabelText("Parts")).toBeNull()
    expect(screen.queryByLabelText("Sound family")).toBeNull()
  })

  it("closes a panel on the second tap", async () => {
    jest.mocked(repo.kanji.findStrokes).mockResolvedValueOnce(["M1"])
    const screen = await renderExplore([])

    fireEvent.press(screen.getByLabelText("Stroke order"))
    expect(screen.getByText("Stroke 1 of 1")).toBeTruthy()
    fireEvent.press(screen.getByLabelText("Stroke order"))
    expect(screen.queryByText("Stroke 1 of 1")).toBeNull()
  })

  it("steps through the strokes and stops at both ends", async () => {
    jest.mocked(repo.kanji.findStrokes).mockResolvedValueOnce(["M1", "M2"])
    const screen = await renderExplore([])

    fireEvent.press(screen.getByLabelText("Stroke order"))
    fireEvent.press(screen.getByLabelText("Previous stroke"))
    expect(screen.getByText("Stroke 1 of 2")).toBeTruthy()
    fireEvent.press(screen.getByLabelText("Next stroke"))

    expect(screen.getByText("Stroke 2 of 2")).toBeTruthy()
    fireEvent.press(screen.getByLabelText("Next stroke"))
    expect(screen.getByText("Stroke 2 of 2")).toBeTruthy()
  })

  describe("with parts", () => {
    const sun: KanjiPart = {
      literal: "日",
      kanjiId: 1,
      meanings: ["day", "sun", "Japan"],
    }
    const blue: KanjiPart = {
      literal: "青",
      kanjiId: 2,
      meanings: ["blue"],
    }
    const shape: KanjiPart = { literal: "龶", meanings: [] }

    async function openParts() {
      jest
        .mocked(repo.kanji.findParts)
        .mockImplementation(async (id) =>
          id === kanji.id ? [sun, blue] : id === blue.kanjiId ? [shape] : [sun],
        )
      jest.mocked(repo.kanji.findByPart).mockResolvedValue([
        {
          id: 7,
          literal: "時",
          meaning: "time",
        },
      ])
      jest.mocked(repo.words.findMadeWith).mockResolvedValue([
        {
          readingId: 70,
          wordId: 700,
          text: "時間",
          kana: "じかん",
          glosses: ["time", "hour"],
        },
      ])
      const screen = await renderExplore([])
      fireEvent.press(screen.getByLabelText("Parts"))
      await flush()
      return screen
    }

    it("shows what the first part means and where it occurs", async () => {
      const screen = await openParts()

      expect(screen.getByText("日: day, sun")).toBeTruthy()
      expect(screen.getByText("Kanji with 日")).toBeTruthy()
      expect(screen.getByText("time")).toBeTruthy()
      expect(screen.getByText("time, hour")).toBeTruthy()
    })

    it("shows the parts inside a part", async () => {
      const screen = await openParts()

      expect(screen.queryByText("龶")).toBeNull()
      fireEvent.press(screen.getByText("青"))
      await flush()

      expect(screen.getByText("青: blue")).toBeTruthy()
      fireEvent.press(screen.getByText("龶"))
      await flush()
      expect(screen.getByText("青: blue")).toBeTruthy()
    })

    it("opens a kanji and a word", async () => {
      const screen = await openParts()

      fireEvent.press(screen.getByText("時間"))
      await flush()
      expect(repo.words.findById).toHaveBeenCalledWith(700)

      fireEvent.press(screen.getByText("時"))
      await flush()
      expect(repo.kanji.findById).toHaveBeenLastCalledWith(7)
    })
  })

  it("shows the kanji of the sound family, each with a word", async () => {
    const members = ["性", "星", "牲", "姓"].map((literal, index) => ({
      id: index + 1,
      literal,
    }))
    jest.mocked(repo.kanji.findSoundFamily).mockResolvedValueOnce({
      component: "生",
      sound: "セイ",
      members,
    })
    jest.mocked(repo.words.findWithSound).mockResolvedValue(
      new Map([
        [
          1,
          {
            readingId: 10,
            wordId: 100,
            text: "女性",
            kana: "じょせい",
            glosses: ["woman"],
          },
        ],
      ]),
    )
    const screen = await renderExplore([])

    fireEvent.press(screen.getByLabelText("Sound family"))
    await flush()

    expect(screen.getByText(/^生 often gives the sound セイ\./)).toBeTruthy()
    expect(screen.getByText("じょせい")).toBeTruthy()
    expect(screen.queryByText("姓")).toBeNull()

    fireEvent.press(screen.getByText("Show more"))
    await flush()
    expect(screen.getByText("姓")).toBeTruthy()

    fireEvent.press(screen.getByText("星"))
    await flush()
    expect(repo.kanji.findById).toHaveBeenLastCalledWith(2)
  })

  it("moves through the kanji of the level it was opened from", async () => {
    jest.mocked(repo.kanji.findPlace).mockResolvedValue({
      position: 1,
      total: 80,
      nextId: 2,
    })
    const params = { kanjiId: kanji.id, level: Level.JLPT_N5 }
    const screen = await renderScreens({ name: "Explore", params })

    expect(screen.getByText("1 / 80")).toBeTruthy()
    fireEvent.press(screen.getByLabelText("Next"))
    await flush()

    expect(repo.kanji.findById).toHaveBeenLastCalledWith(2)
  })
})
