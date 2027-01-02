import { StyleSheet } from "react-native"
import { fireEvent, within } from "@testing-library/react-native"
import { Level } from "@constants/levels"
import type { GrammarDetails } from "@constants/records/GrammarRecord"
import { repo } from "@db/repo"
import { flush, renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

const grammar: GrammarDetails = {
  id: 1009470,
  pattern: "〜なら",
  forms: ["なら"],
  meanings: [
    {
      id: 7,
      glosses: ["if", "in case"],
      note: "hypothetical form of だ",
      example: {
        id: 1,
        furigana: [["雨", "あめ"], ["なら"], ["行", "い"], ["かない。"]],
        translation: "I will not go if it rains.",
      },
    },
    { id: 8, glosses: ["as for"] },
  ],
}

function renderGrammar() {
  const params = { grammarId: grammar.id, level: Level.JLPT_N4 }
  return renderScreens({ name: "Grammar", params })
}

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(repo.grammar.findById).mockResolvedValue(grammar)
})

describe("GrammarScreen", () => {
  it("shows the pattern with all of its meanings", async () => {
    const screen = await renderGrammar()

    expect(screen.getByText("〜なら")).toBeTruthy()
    expect(screen.getByText("if, in case")).toBeTruthy()
    expect(screen.getByText("as for")).toBeTruthy()
  })

  it("tells how a meaning is used", async () => {
    const screen = await renderGrammar()

    expect(screen.getByText("hypothetical form of だ")).toBeTruthy()
  })

  it("marks the grammar in its example", async () => {
    const screen = await renderGrammar()

    const getColor = (text: string) => {
      const sentence = within(screen.getByLabelText("雨なら行かない。"))
      const [found] = sentence.getAllByText(text)
      return StyleSheet.flatten(found.props.style).color
    }
    expect(getColor("な")).toBe(getColor("ら"))
    expect(getColor("な")).not.toBe(getColor("雨"))
    expect(screen.getByText("I will not go if it rains.")).toBeTruthy()
  })

  it("opens the examples of a tapped meaning", async () => {
    const screen = await renderGrammar()

    fireEvent.press(screen.getByLabelText("Examples of if, in case"))
    await flush()

    expect(repo.examples.findByMeaning).toHaveBeenCalledWith(7)
  })

  it("goes on to the next grammar of the level", async () => {
    const place = {
      position: 1,
      total: 2,
      nextId: 1009660,
    }
    jest.mocked(repo.grammar.findPlace).mockResolvedValue(place)
    const screen = await renderGrammar()

    fireEvent.press(screen.getByLabelText("Next"))
    await flush()

    expect(repo.grammar.findById).toHaveBeenLastCalledWith(1009660)
  })
})
