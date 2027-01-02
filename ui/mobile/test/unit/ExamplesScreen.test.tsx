import { fireEvent, type RenderAPI } from "@testing-library/react-native"
import type { MeaningExamples } from "@constants/records/ExampleRecord"
import { repo } from "@db/repo"
import { flush, renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

const GLOSSES = ["to call out to", "to hail", "to invite"]
const LINE = GLOSSES.join(", ")

/** Opens a meaning whose translations take the given number of lines. */
async function renderGlosses(lineCount: number): Promise<RenderAPI> {
  jest.mocked(repo.examples.findByMeaning).mockResolvedValue({
    word: "呼ぶ",
    isGrammar: false,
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
      isGrammar: false,
      kana: ["いちば"],
      spellings: [],
      glosses: ["market", "marketplace"],
      examples: [
        {
          id: 1,
          furigana: [
            ["市", "いち"],
            ["場", "ば"],
            ["へ"],
            ["行", "い"],
            ["く。"],
          ],
          translation: "I go to the market.",
        },
        {
          id: 2,
          furigana: [
            ["市", "いち"],
            ["場", "ば"],
            ["は"],
            ["休", "やす"],
            ["みだ。"],
          ],
          translation: "The market is closed.",
        },
      ],
    })

    const params = { meaningId: 7 }
    const screen = await renderScreens({ name: "Examples", params })

    expect(screen.getByText("いちば")).toBeTruthy()
    expect(screen.getByLabelText("market, marketplace")).toBeTruthy()
    expect(screen.getByLabelText("市場へ行く。")).toBeTruthy()
    expect(screen.getByLabelText("市場は休みだ。")).toBeTruthy()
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

  describe("with grammar", () => {
    async function renderGrammar(grammar: Partial<MeaningExamples>) {
      jest.mocked(repo.examples.findByMeaning).mockResolvedValue({
        word: "〜割に",
        isGrammar: true,
        kana: ["わりに"],
        spellings: ["割に", "わりに"],
        glosses: ["considering", "despite"],
        examples: [],
        ...grammar,
      })
      return renderScreens({ name: "Examples", params: { meaningId: 7 } })
    }

    it("lists every translation from the start", async () => {
      const screen = await renderGrammar({})

      const numbers = screen.getAllByText(/^\d\.$/)
      expect(numbers).toHaveLength(2)
      expect(screen.getByText("considering")).toBeTruthy()
      expect(screen.getByText("despite")).toBeTruthy()
    })

    it("does not number a single translation", async () => {
      const screen = await renderGrammar({ glosses: ["cannot"] })

      expect(screen.getByText("cannot")).toBeTruthy()
      expect(screen.queryByText("1.")).toBeNull()
    })

    it("shows how to read a pattern with kanji", async () => {
      const screen = await renderGrammar({})

      expect(screen.getByText("わりに")).toBeTruthy()
    })
  })
})
