import { fireEvent } from "@testing-library/react-native"
import { Level } from "@constants/levels"
import { repo } from "@db/repo"
import type { KanjiDetails, WordGroup } from "@constants/records/KanjiRecord"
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
