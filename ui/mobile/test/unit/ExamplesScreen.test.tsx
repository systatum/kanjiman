import { repo } from "@db/repo"
import { renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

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
    expect(screen.getByText("market, marketplace")).toBeTruthy()
    expect(screen.getByText("へ行く。")).toBeTruthy()
    // Counts the heading and the word that each sentence marks.
    expect(screen.getAllByText("市場")).toHaveLength(3)
    expect(screen.getByText("The market is closed.")).toBeTruthy()
  })
})
