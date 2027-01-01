import "detox"
import { beforeAll, describe, it } from "@jest/globals"
import { tapOn, waitUntilVisible } from "@test/e2e/tools/interactivity"

const FIRST_LAUNCH_TIMEOUT = 60_000

describe("Exploring", () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true, delete: true })
  })

  it("lists the levels of both systems from the bundled dictionary", async () => {
    await waitUntilVisible(by.label("JLPT N5, 80 kanji"), FIRST_LAUNCH_TIMEOUT)
    await tapOn(by.text("School year"))
    await waitUntilVisible(by.label("School Year 1, 80 kanji"))
  })

  it("leads from a level to a word, its neighbor and its examples", async () => {
    await tapOn(by.text("JLPT"))
    await tapOn(by.label("JLPT N5, 80 kanji"))
    await waitUntilVisible(by.text("Words"))
    await tapOn(by.label("私, わたし, I, me"))
    await waitUntilVisible(by.text("6 / 706"))
    await tapOn(by.label("Examples of I, me"))
    await waitUntilVisible(by.text("Examples"))
    await tapOn(by.label("Back"))
    await tapOn(by.label("Next"))
    await waitUntilVisible(by.text("7 / 706"))
    await tapOn(by.label("Back"))
    await waitUntilVisible(by.text("Words"))
  })
})
