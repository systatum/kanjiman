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
})
