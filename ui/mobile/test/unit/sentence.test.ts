import { splitSentence } from "@services/sentence"

describe("splitSentence", () => {
  it("separates the studied word from the text around it", () => {
    expect(splitSentence("昨日は生物の試験だ。", ["生物"])).toEqual({
      before: "昨日は",
      word: "生物",
      after: "の試験だ。",
    })
  })

  it("marks the unchanging part when the ending differs", () => {
    const { word } = splitSentence("京都で生まれた。", ["生まれる", "うまれる"])

    expect(word).toBe("生まれ")
  })

  it("falls back to another form of the word", () => {
    const { word } = splitSentence("タバコを吸う。", ["煙草", "タバコ"])

    expect(word).toBe("タバコ")
  })

  it("never marks a single kana of a word", () => {
    const sentence = "この本はすごい。"

    expect(splitSentence(sentence, ["為る", "する"])).toEqual({
      before: sentence,
      word: "",
      after: "",
    })
  })
})
