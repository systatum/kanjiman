import React from "react"
import { act, render } from "@testing-library/react-native"
import { prepareDictionary } from "@db/repo"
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
    jest.mocked(prepareDictionary).mockImplementation((onProgress) => {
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

  it("shows nothing of the preparation on later launches", async () => {
    jest.mocked(prepareDictionary).mockReturnValue(new Promise(() => {}))
    const screen = render(<App />)
    await flush()

    expect(screen.queryByLabelText("Preparing the dictionary")).toBeNull()
  })

  it("explains a launch that failed", async () => {
    jest.mocked(prepareDictionary).mockRejectedValue(new Error("disk full"))
    const screen = render(<App />)
    await flush()

    screen.getByText(/The dictionary could not be opened/)
  })
})
