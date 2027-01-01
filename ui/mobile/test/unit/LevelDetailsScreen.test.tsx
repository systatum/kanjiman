import { fireEvent } from "@testing-library/react-native"
import { Level } from "@constants/levels"
import type { WordSummary } from "@constants/records/WordRecord"
import { repo } from "@db/repo"
import { flush, renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

function createWord(word: Partial<WordSummary>): WordSummary {
  return {
    id: 1,
    text: "先生",
    kana: ["せんせい"],
    gloss: "teacher, instructor",
    ...word,
  }
}

function renderLevel() {
  const params = { level: Level.JLPT_N5, title: "JLPT N5" }
  return renderScreens({ name: "LevelDetails", params })
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(repo.words.findByLevel).mockResolvedValue([createWord({})])
  jest
    .mocked(repo.kanji.findByLevel)
    .mockResolvedValue([{ id: 20154, literal: "人" }])
})

describe("LevelDetailsScreen", () => {
  it("opens with the words of the level", async () => {
    const screen = await renderLevel()

    expect(screen.getByText("JLPT N5")).toBeTruthy()
    expect(screen.getByText("先生")).toBeTruthy()
    expect(screen.getByText("せんせい")).toBeTruthy()
    expect(screen.getByText("teacher, instructor")).toBeTruthy()
    expect(repo.words.findByLevel).toHaveBeenCalledWith(Level.JLPT_N5)
  })

  it("shows the kanji of the level on the other tab", async () => {
    const screen = await renderLevel()

    fireEvent.press(screen.getByLabelText("Kanji"))
    await flush()

    expect(screen.getByText("人")).toBeTruthy()
  })

  it("opens a tapped word with the list of its level", async () => {
    const screen = await renderLevel()

    fireEvent.press(
      screen.getByLabelText("先生, せんせい, teacher, instructor"),
    )
    await flush()

    expect(repo.words.findById).toHaveBeenCalledWith(1)
    expect(repo.words.findPlace).toHaveBeenCalledWith(1, Level.JLPT_N5)
  })

  it("opens a tapped kanji with the list of its level", async () => {
    const screen = await renderLevel()

    fireEvent.press(screen.getByText("Kanji"))
    fireEvent.press(screen.getByText("人"))
    await flush()

    expect(repo.kanji.findPlace).toHaveBeenCalledWith(20154, Level.JLPT_N5)
  })

  it("shows the word in the box and all of its readings beside it", async () => {
    const word = createWord({ text: "包む", kana: ["くるむ", "つつむ"] })
    jest.mocked(repo.words.findByLevel).mockResolvedValue([word])
    const screen = await renderLevel()

    const texts = screen.getAllByText(/む$/).map((node) => node.props.children)
    expect(texts).toEqual(["包む", "くるむ, つつむ"])
  })

  it("shows the reading of a word without kanji too", async () => {
    const word = createWord({ text: "カメラ", kana: ["カメラ"] })
    jest.mocked(repo.words.findByLevel).mockResolvedValue([word])
    const screen = await renderLevel()

    expect(screen.getAllByText("カメラ")).toHaveLength(2)
  })
})
