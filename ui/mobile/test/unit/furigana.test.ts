import type { SentencePiece } from "@constants/records/ExampleRecord"
import { splitIntoUnits, splitSentence } from "@services/furigana"

/** Shows the units as lines of text, with each reading in brackets. */
function describeUnits(pieces: SentencePiece[], forms: string[] = []) {
  return splitIntoUnits(pieces, forms).map((unit) =>
    unit.map(({ text, kana }) => (kana ? `${text}(${kana})` : text)).join("+"),
  )
}

describe("splitIntoUnits", () => {
  it("keeps a reading with its kanji and splits the kana", () => {
    const pieces: SentencePiece[] = [["友", "とも"], ["達", "だち"], ["です"]]

    expect(describeUnits(pieces)).toEqual(["友(とも)", "達(だち)", "で", "す"])
  })

  it("keeps the reading of a whole word above the whole word", () => {
    const pieces: SentencePiece[] = [["今日", "きょう"], ["は"]]

    expect(describeUnits(pieces)).toEqual(["今日(きょう)", "は"])
  })

  it("shows a kanji without a reading like any other character", () => {
    const pieces: SentencePiece[] = [["人が"], ["来", "き"], ["た。"]]

    expect(describeUnits(pieces)).toEqual(["人", "が", "来(き)", "た。"])
  })

  it("never starts a line with a mark that ends a phrase", () => {
    const pieces: SentencePiece[] = [["雨", "あめ"], ["だ。」"]]

    expect(describeUnits(pieces)).toEqual(["雨(あめ)", "だ。」"])
    expect(describeUnits([["雨", "あめ"], ["、"]])).toEqual(["雨(あめ)+、"])
  })

  it("never ends a line with an opening bracket", () => {
    const pieces: SentencePiece[] = [["「"], ["雨", "あめ"], ["」と"]]

    expect(describeUnits(pieces)).toEqual(["「+雨(あめ)+」", "と"])
  })

  it("never starts a line with a small kana or a long sound", () => {
    expect(describeUnits([["きょうパーティ"]])).toEqual([
      "きょ",
      "う",
      "パー",
      "ティ",
    ])
  })

  it("keeps a Latin word together, with the space after it", () => {
    expect(describeUnits([["New Yorkへ"]])).toEqual(["New\u00a0", "York", "へ"])
  })

  it("marks the studied word, also across kanji and kana", () => {
    const pieces: SentencePiece[] = [
      ["本", "ほん"],
      ["を"],
      ["読", "よ"],
      ["む。"],
    ]

    const parts = splitIntoUnits(pieces, ["読む"]).flat()

    expect(parts.filter(({ isStudied }) => isStudied)).toEqual([
      {
        text: "読",
        kana: "よ",
        isStudied: true,
      },
      {
        text: "む",
        kana: undefined,
        isStudied: true,
      },
    ])
  })

  it("marks a whole reading if the studied word is a part of it", () => {
    const [[part]] = splitIntoUnits([["今日", "きょう"]], ["今"])

    expect(part).toEqual({
      text: "今日",
      kana: "きょう",
      isStudied: true,
    })
  })

  it("loses no text", () => {
    const pieces: SentencePiece[] = [
      ["「"],
      ["今日", "きょう"],
      ["は𠮷！」(OK)"],
    ]

    const text = splitIntoUnits(pieces, ["今日"])
      .flat()
      .map((part) => part.text)
      .join("")

    expect(text).toBe("「今日は𠮷！」(OK)")
  })
})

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
