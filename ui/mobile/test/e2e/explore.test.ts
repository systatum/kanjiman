import "detox"
import { beforeAll, describe, it } from "@jest/globals"
import { tapOn, waitUntilVisible } from "@test/e2e/tools/interactivity"

// Fills the whole dictionary, which takes a few minutes in a debug build.
const FIRST_LAUNCH_TIMEOUT = 240_000
const FIRST_TEST_TIMEOUT = 270_000

describe("Exploring", () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true, delete: true })
  })

  it(
    "lists the levels of both systems from the bundled dataset",
    async () => {
      await waitUntilVisible(
        by.label("JLPT N5, 80 kanji"),
        FIRST_LAUNCH_TIMEOUT,
      )
      await tapOn(by.text("School year"))
      await waitUntilVisible(by.label("School Year 1, 80 kanji"))
    },
    FIRST_TEST_TIMEOUT,
  )

  it("leads from a level to a word, its neighbor and its examples", async () => {
    await tapOn(by.text("JLPT"))
    await tapOn(by.label("JLPT N5, 80 kanji"))
    await waitUntilVisible(by.text("Words"))
    await tapOn(by.label("私, わたし, I, me"))
    await waitUntilVisible(by.text("6 / 834"))
    await tapOn(by.label("Examples of I, me"))
    await waitUntilVisible(by.text("Examples"))
    await tapOn(by.label("Back"))
    await tapOn(by.label("Next"))
    await waitUntilVisible(by.text("7 / 834"))
    await tapOn(by.label("Back"))
    await waitUntilVisible(by.text("Words"))
  })

  it("leads from a kanji to the words of each of its readings", async () => {
    await tapOn(by.text("Kanji"))
    await tapOn(by.text("生"))
    await waitUntilVisible(by.text("Explore"))
    await waitUntilVisible(by.text("せい"))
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
