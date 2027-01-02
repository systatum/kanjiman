import "detox"
import { beforeAll, describe, expect, it } from "@jest/globals"
import {
  countOverlaps,
  getCenterDistance,
  isAbove,
  isInside,
  measureAll,
} from "@test/e2e/tools/frames"
import { tapOn, waitUntilVisible } from "@test/e2e/tools/interactivity"

// Fills the whole dictionary, which takes a few minutes in a debug build.
const FIRST_LAUNCH_TIMEOUT = 240_000
const FIRST_TEST_TIMEOUT = 270_000

// Has readings that are wider than their kanji, and takes more than one line.
const SENTENCE = "「私は幸福だわ」と彼女は心の中で思った。"
const MIN_GAP = 4
const READINGS = [
  ["私", "わたし"],
  ["幸", "こう"],
  ["心", "こころ"],
  ["中", "なか"],
]

describe("Exploring", () => {
  beforeAll(async () => {
    // Detox waits for animations to end, and those of the welcome screen never do.
    await device.launchApp({
      newInstance: true,
      delete: true,
      launchArgs: { detoxEnableSynchronization: "NO" },
    })
  })

  it(
    "leads from the welcome screen to the levels of both systems",
    async () => {
      await tapOn(by.text("Start Using"), FIRST_LAUNCH_TIMEOUT)
      await waitUntilVisible(
        by.label("JLPT N5, 80 kanji"),
        FIRST_LAUNCH_TIMEOUT,
      )
      await device.enableSynchronization()
      await tapOn(by.text("School year"))
      await waitUntilVisible(by.label("School Year 1, 80 kanji"))
    },
    FIRST_TEST_TIMEOUT,
  )

  it("leads from a level to a word, its neighbor and its examples", async () => {
    await tapOn(by.text("JLPT"))
    await tapOn(by.label("JLPT N5, 80 kanji"))
    await waitUntilVisible(by.text("Words"))
    await tapOn(by.text("私"))
    await waitUntilVisible(by.text("4 / 847"))
    await tapOn(by.label("Examples of I, me"))
    await waitUntilVisible(by.text("Examples"))
    await tapOn(by.label("Back"))
    await tapOn(by.label("Next"))
    await waitUntilVisible(by.text("5 / 847"))
    await tapOn(by.label("Back"))
    await waitUntilVisible(by.text("Words"))
  })

  it("centers each reading above its kanji, without touching other text", async () => {
    const findInSentence = (text: string | RegExp) =>
      by.text(text).withAncestor(by.label(SENTENCE))

    await tapOn(by.text("私"))
    await tapOn(by.label("Examples of I, me"))
    await waitUntilVisible(by.label(SENTENCE), FIRST_LAUNCH_TIMEOUT)

    for (const [text, reading] of READINGS) {
      const [kanji] = await measureAll(findInSentence(text))
      const [kana] = await measureAll(findInSentence(reading))
      expect(getCenterDistance(kana, kanji)).toBeLessThanOrEqual(1)
      expect(isAbove(kana, kanji)).toBe(true)
      expect(kana.height / kanji.height).toBeCloseTo(0.5, 1)
    }
    // Keeps neighbors apart, since both readings are as wide as their kanji.
    const [first] = await measureAll(findInSentence("こう"))
    const [second] = await measureAll(findInSentence("ふく"))
    expect(second.x - (first.x + first.width)).toBeGreaterThan(MIN_GAP)
    const [sentence] = await measureAll(by.label(SENTENCE))
    const texts = await measureAll(findInSentence(/.+/))
    expect(texts.length).toBeGreaterThan(READINGS.length)
    expect(texts.filter((text) => !isInside(text, sentence))).toEqual([])
    expect(countOverlaps(texts)).toBe(0)

    await tapOn(by.label("Back"))
    await tapOn(by.label("Back"))
    await waitUntilVisible(by.text("Words"))
  })

  it("leads from a kanji to the words of each of its readings", async () => {
    await tapOn(by.text("Kanji"))
    await tapOn(by.text("生"))
    await waitUntilVisible(by.text("Explore"))
    await waitUntilVisible(by.label("せい, 先生、学生"))
  })

  it("shows the parts, strokes and sound family of a kanji", async () => {
    await tapOn(by.label("Parts"))
    await waitUntilVisible(by.text("Kanji with 生"))
    await tapOn(by.label("Stroke order"))
    await tapOn(by.label("Next stroke"))
    await waitUntilVisible(by.text("Stroke 2 of 5"))
    await tapOn(by.label("Sound family"))
    await waitUntilVisible(by.text("じょせい"))
  })

  it("keeps the dictionary for the next launch", async () => {
    await device.launchApp({ newInstance: true })
    await waitUntilVisible(by.label("JLPT N5, 80 kanji"))
  })
})
