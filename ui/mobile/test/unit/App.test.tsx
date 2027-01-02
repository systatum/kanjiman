import React from "react"
import { act, fireEvent, render } from "@testing-library/react-native"
import {
  onDictionaryDamage,
  repairDictionary,
  repo,
  prepareDictionary,
} from "@db/repo"
import { DEFAULT_REGISTRY, RegistryKey } from "@constants/registry"
import App from "@ui/index"
import { flush } from "@test/unit/tools/screen"

jest.mock("@db/repo")
// Gives the screen a size at once, which only a phone reports.
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
)

/** Opens the app as a learner who has left the welcome screen before. */
async function openAgain() {
  jest
    .mocked(repo.registry.get)
    .mockImplementation(async (key) =>
      key === RegistryKey.HAS_STARTED ? true : DEFAULT_REGISTRY[key],
    )
  const screen = render(<App />)
  await flush()
  return screen
}

describe("App", () => {
  it("shows the progress of a dictionary that is filled again", async () => {
    let finish = () => {}
    jest.mocked(prepareDictionary).mockImplementation(({ onProgress }) => {
      onProgress(0.42)
      return new Promise((resolve) => {
        finish = resolve
      })
    })
    const screen = await openAgain()

    const bar = screen.getByLabelText("Preparing the dictionary")
    expect(bar.props.accessibilityValue.now).toBe(42)

    await act(async () => finish())
    await flush()
    screen.getByText("Choose a level")
  })

  it("loads the lists again once the whole dictionary is there", async () => {
    let complete = () => {}
    jest
      .mocked(prepareDictionary)
      .mockImplementation(async ({ onComplete }) => {
        complete = onComplete
      })
    await openAgain()
    const loads = jest.mocked(repo.levels.findBySystem).mock.calls.length

    await act(async () => complete())
    await flush()

    expect(jest.mocked(repo.levels.findBySystem).mock.calls).toHaveLength(
      loads + 1,
    )
  })

  it("shows nothing of the preparation on later launches", async () => {
    jest.mocked(prepareDictionary).mockReturnValue(new Promise(() => {}))
    const screen = await openAgain()

    expect(screen.queryByLabelText("Preparing the dictionary")).toBeNull()
  })

  it("explains a launch that failed", async () => {
    jest.mocked(prepareDictionary).mockRejectedValue(new Error("disk full"))
    const screen = await openAgain()

    screen.getByText(/The dictionary could not be opened/)
  })

  it("fills the dictionary again when a screen finds it damaged", async () => {
    jest.mocked(prepareDictionary).mockResolvedValue()
    let reportDamage = () => {}
    jest.mocked(onDictionaryDamage).mockImplementation((listener) => {
      reportDamage = listener
      return () => {}
    })
    let finish = () => {}
    jest.mocked(repairDictionary).mockImplementation(({ onProgress }) => {
      onProgress(0)
      return new Promise((resolve) => {
        finish = resolve
      })
    })
    const screen = await openAgain()

    await act(async () => reportDamage())

    screen.getByLabelText("Preparing the dictionary")
    await act(async () => finish())
    await flush()
    screen.getByText("Choose a level")
  })

  describe("on the first launch", () => {
    async function openFirst() {
      jest
        .mocked(repo.registry.get)
        .mockImplementation(async (key) => DEFAULT_REGISTRY[key])
      const screen = render(<App />)
      await flush()
      return screen
    }

    it("waits for the learner, even if everything is ready", async () => {
      jest.mocked(prepareDictionary).mockResolvedValue()
      const screen = await openFirst()
      expect(screen.queryByText("Choose a level")).toBeNull()

      fireEvent.press(screen.getByText("Start Using"))
      await flush()

      screen.getByText("Choose a level")
      expect(repo.registry.set).toHaveBeenCalledWith(
        RegistryKey.HAS_STARTED,
        true,
      )
    })

    it("shows the progress after an early tap, then moves on", async () => {
      let finish = () => {}
      jest.mocked(prepareDictionary).mockImplementation(({ onProgress }) => {
        onProgress(0.42)
        return new Promise((resolve) => {
          finish = resolve
        })
      })
      const screen = await openFirst()

      fireEvent.press(screen.getByText("Start Using"))

      const bar = screen.getByLabelText("Preparing the dictionary")
      expect(bar.props.accessibilityValue.now).toBe(42)
      await act(async () => finish())
      await flush()
      screen.getByText("Choose a level")
    })
  })
})
