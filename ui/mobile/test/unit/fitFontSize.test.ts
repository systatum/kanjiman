import { fitFontSize } from "@ui/fragments/MasteryTile/fitFontSize"

// Measures the space inside a box in the list of words.
const space = {
  width: 93,
  height: 47,
  fontSize: 25,
  lineHeight: 1.2,
}

describe("fitFontSize", () => {
  it("keeps the size of a short word", () => {
    expect(fitFontSize("笑う", space)).toBe(25)
  })

  it("shrinks a longer word until it fits on one line", () => {
    expect(fitFontSize("どんどん", space)).toBe(23)
    expect(fitFontSize("コミュニティ", space)).toBe(15)
  })

  it("uses two lines once one line gets too small", () => {
    expect(fitFontSize("コミュニケーション", space)).toBe(15)
  })

  it("fits a word of any length into the box", () => {
    for (let length = 1; length <= 40; length += 1) {
      const size = fitFontSize("あ".repeat(length), space)
      const charactersPerLine = Math.floor(space.width / size)
      const lineCount = Math.ceil(length / charactersPerLine)

      expect(lineCount).toBeLessThanOrEqual(2)
      expect(lineCount * size * space.lineHeight).toBeLessThanOrEqual(47)
    }
  })
})
