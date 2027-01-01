import { fireEvent, type RenderAPI } from "@testing-library/react-native"
import { repo } from "@db/repo"
import { flush, renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

const GLOSSES = ["to call out to", "to hail", "to invite"]
const LINE = GLOSSES.join(", ")

/** Opens a meaning whose translations take the given number of lines. */
async function renderGlosses(lineCount: number): Promise<RenderAPI> {
  jest.mocked(repo.examples.findByMeaning).mockResolvedValue({
    word: "呼ぶ",
    kana: ["よぶ"],
    spellings: [],
    glosses: GLOSSES,
    examples: [],
  })
  const params = { meaningId: 7 }
  const screen = await renderScreens({ name: "Examples", params })
  const lines = Array.from({ length: lineCount }, () => ({}))
  const texts = screen.getAllByText(LINE)
  fireEvent(texts[texts.length - 1], "textLayout", { nativeEvent: { lines } })
  return screen
}

describe("ExamplesScreen", () => {
  it("lists every example of the meaning below the word", async () => {
    jest.mocked(repo.examples.findByMeaning).mockResolvedValue({
      word: "市場",
      kana: ["いちば"],
      spellings: [],
      glosses: ["market", "marketplace"],
      examples: [
        {
          id: 1,
          text: "市場へ行く。",
          translation: "I go to the market.",
        },
        {
          id: 2,
          text: "市場は休みだ。",
          translation: "The market is closed.",
        },
      ],
    })

    const params = { meaningId: 7 }
    const screen = await renderScreens({ name: "Examples", params })

    expect(screen.getByText("いちば")).toBeTruthy()
    expect(screen.getByLabelText("market, marketplace")).toBeTruthy()
    expect(screen.getByText("へ行く。")).toBeTruthy()
    // Counts the heading and the word that each sentence marks.
    expect(screen.getAllByText("市場")).toHaveLength(3)
    expect(screen.getByText("The market is closed.")).toBeTruthy()
  })

  it("turns translations that are cut off into a numbered list", async () => {
    const screen = await renderGlosses(2)
    expect(screen.queryByText("1.")).toBeNull()

    fireEvent.press(screen.getByLabelText(LINE))

    const numbers = screen.getAllByText(/^\d\.$/)
    expect(numbers.map(({ props }) => props.children)).toEqual([
      "1.",
      "2.",
      "3.",
    ])
    GLOSSES.forEach((gloss) => expect(screen.getByText(gloss)).toBeTruthy())
  })

  it("turns the list back into one line", async () => {
    const screen = await renderGlosses(2)

    fireEvent.press(screen.getByLabelText(LINE))
    fireEvent.press(screen.getByLabelText(LINE))
    await flush()

    expect(screen.queryByText("1.")).toBeNull()
  })

  it("keeps translations that fit on their line", async () => {
    const screen = await renderGlosses(1)

    fireEvent.press(screen.getByLabelText(LINE))

    expect(screen.queryByText("1.")).toBeNull()
  })
})
