import { fireEvent } from "@testing-library/react-native"
import { Level } from "@constants/levels"
import { repo } from "@db/repo"
import type { WordDetails } from "@constants/records/WordRecord"
import { flush, renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

const word: WordDetails = {
  id: 1,
  text: "生物",
  kanji: [
    {
      id: 29983,
      literal: "生",
    },
  ],
  readings: [
    {
      id: 11,
      kana: ["せいぶつ"],
      spellings: [],
      level: { jlpt: "N3" },
      levels: [Level.JLPT_N3, Level.SCHOOL_3],
      isUsuallyKana: false,
      meanings: [
        {
          id: 111,
          glosses: ["living thing", "organism"],
          example: {
            id: 1111,
            furigana: [
              ["水", "みず"],
              ["がなければ、"],
              ["生", "せい"],
              ["物", "ぶつ"],
              ["は"],
              ["生", "い"],
              ["きられない。"],
            ],
            translation: "No living things could live without water.",
          },
        },
        {
          id: 112,
          glosses: ["biology"],
        },
      ],
    },
    {
      id: 12,
      kana: ["なまもの"],
      spellings: ["生もの"],
      level: { jlpt: "N1" },
      levels: [Level.JLPT_N1, Level.SCHOOL_3],
      isUsuallyKana: true,
      meanings: [
        {
          id: 121,
          glosses: ["raw food"],
        },
      ],
    },
  ],
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(repo.words.findById).mockResolvedValue(word)
})

describe("WordScreen", () => {
  it("opens the first reading with its meanings and example", async () => {
    const screen = await renderScreens({ name: "Word", params: { wordId: 1 } })

    expect(screen.getByText("2 readings")).toBeTruthy()
    expect(screen.getByText("living thing, organism")).toBeTruthy()
    const translation = "No living things could live without water."
    expect(screen.getByText(translation)).toBeTruthy()
    expect(screen.queryByText("Usually written in kana")).toBeNull()
  })

  it("shows the level of each reading", async () => {
    const screen = await renderScreens({ name: "Word", params: { wordId: 1 } })

    expect(screen.getByText("N3")).toBeTruthy()
    expect(screen.getByText("N1")).toBeTruthy()
  })

  it("opens the reading of the level that the learner came from", async () => {
    const params = { wordId: 1, level: Level.JLPT_N1 }
    const screen = await renderScreens({ name: "Word", params })

    expect(screen.getByText("Usually written in kana")).toBeTruthy()
    expect(screen.queryByText("living thing, organism")).toBeNull()
  })

  it("opens another reading when its title is tapped", async () => {
    const screen = await renderScreens({ name: "Word", params: { wordId: 1 } })

    fireEvent.press(screen.getByLabelText("なまもの, N1, raw food"))

    expect(screen.getByText("Usually written in kana")).toBeTruthy()
  })

  it("lets only meanings with an example open the examples", async () => {
    const screen = await renderScreens({ name: "Word", params: { wordId: 1 } })

    expect(screen.queryByLabelText("Examples of biology")).toBeNull()
    fireEvent.press(screen.getByLabelText("Examples of living thing, organism"))
    await flush()

    expect(repo.examples.findByMeaning).toHaveBeenCalledWith(111)
  })

  it("moves through the list that the word was opened from", async () => {
    jest.mocked(repo.words.findPlace).mockResolvedValue({
      position: 1,
      total: 706,
      nextId: 2,
    })
    const params = { wordId: 1, level: Level.JLPT_N5 }
    const screen = await renderScreens({ name: "Word", params })

    expect(screen.getByText("1 / 706")).toBeTruthy()
    const previous = screen.getByLabelText("Previous")
    expect(previous.props.accessibilityState.disabled).toBe(true)
    fireEvent.press(screen.getByLabelText("Next"))
    await flush()

    expect(repo.words.findById).toHaveBeenLastCalledWith(2)
  })

  it("hides the arrows without a list", async () => {
    const screen = await renderScreens({ name: "Word", params: { wordId: 1 } })

    expect(screen.queryByLabelText("Next")).toBeNull()
  })

  it("opens a tapped kanji of the word, if it has an entry", async () => {
    const screen = await renderScreens({ name: "Word", params: { wordId: 1 } })

    fireEvent.press(screen.getAllByText("物")[0])
    expect(repo.kanji.findById).not.toHaveBeenCalled()

    fireEvent.press(screen.getAllByText("生")[0])
    await flush()
    expect(repo.kanji.findById).toHaveBeenCalledWith(29983)
  })
})
