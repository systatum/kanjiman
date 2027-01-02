import React from "react"
import { StyleSheet } from "react-native"
import { render, type RenderAPI } from "@testing-library/react-native"
import type { SentencePiece } from "@constants/records/ExampleRecord"
import FuriganaText from "@ui/fragments/FuriganaText"

const SIZE = 20
const PIECES: SentencePiece[] = [
  ["今日", "きょう"],
  ["の"],
  ["志", "こころざし"],
  ["。"],
]

function renderSentence(forms: string[] = []): RenderAPI {
  return render(<FuriganaText pieces={PIECES} forms={forms} size={SIZE} />)
}

function findStyle(screen: RenderAPI, text: string) {
  return StyleSheet.flatten(screen.getByText(text).props.style)
}

describe("FuriganaText", () => {
  it("shows each reading at half the size of its kanji", () => {
    const screen = renderSentence()

    expect(findStyle(screen, "今日").fontSize).toBe(SIZE)
    expect(findStyle(screen, "きょう").fontSize).toBe(SIZE / 2)
  })

  it("leaves a gap on both sides of a reading", () => {
    const screen = renderSentence()

    expect(findStyle(screen, "きょう").marginHorizontal).toBeGreaterThan(0)
  })

  it("keeps a reading on one line", () => {
    const screen = renderSentence()

    expect(screen.getByText("こころざし").props.numberOfLines).toBe(1)
  })

  it("marks the studied word together with its reading", () => {
    const screen = renderSentence(["今日"])

    const { color } = findStyle(screen, "今日")
    expect(findStyle(screen, "きょう").color).toBe(color)
    expect(findStyle(screen, "志").color).not.toBe(color)
  })

  it("reads the whole sentence out as one", () => {
    const screen = renderSentence()

    expect(screen.getByLabelText("今日の志。")).toBeTruthy()
  })
})
