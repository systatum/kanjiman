import React from "react"
import { act, render } from "@testing-library/react-native"
import {
  onDictionaryDamage,
  repairDictionary,
  repo,
  startDatabases,
} from "@db/repo"
import App from "@ui/index"
import { flush } from "@test/unit/tools/screen"

jest.mock("@db/repo")
// Gives the screen a size at once, which only a phone reports.
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
)

describe("App", () => {
  it("shows the progress of the first launch, then the levels", async () => {
    let finish = () => {}
    jest.mocked(startDatabases).mockImplementation(({ onProgress }) => {
      onProgress(0.42)
      return new Promise((resolve) => {
        finish = resolve
      })
    })
    const screen = render(<App />)
    await flush()

    const bar = screen.getByLabelText("Preparing the dictionary")
    expect(bar.props.accessibilityValue.now).toBe(42)

    await act(async () => finish())
    await flush()
    screen.getByText("Choose a level")
  })

  it("loads the lists again once the whole dictionary is there", async () => {
    let complete = () => {}
    jest.mocked(startDatabases).mockImplementation(async ({ onComplete }) => {
      complete = onComplete
    })
    render(<App />)
    await flush()
    const loads = jest.mocked(repo.levels.findBySystem).mock.calls.length

    await act(async () => complete())
    await flush()

    expect(jest.mocked(repo.levels.findBySystem).mock.calls).toHaveLength(
      loads + 1,
    )
  })

  it("shows nothing of the preparation on later launches", async () => {
    jest.mocked(startDatabases).mockReturnValue(new Promise(() => {}))
    const screen = render(<App />)
    await flush()

    expect(screen.queryByLabelText("Preparing the dictionary")).toBeNull()
  })

  it("explains a launch that failed", async () => {
    jest.mocked(startDatabases).mockRejectedValue(new Error("disk full"))
    const screen = render(<App />)
    await flush()

    screen.getByText(/The dictionary could not be opened/)
  })

  it("fills the dictionary again when a screen finds it damaged", async () => {
    jest.mocked(startDatabases).mockResolvedValue()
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
    const screen = render(<App />)
    await flush()

    await act(async () => reportDamage())

    screen.getByLabelText("Preparing the dictionary")
    await act(async () => finish())
    await flush()
    screen.getByText("Choose a level")
  })
})
