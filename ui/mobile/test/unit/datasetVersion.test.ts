import { readMeta } from "@db/dictionary"
import { version } from "../../app.json"

const mockFile = "../../data/dist/kanjiman.json.zst"

// Reads the real dataset in the way that a phone does.
jest.mock("@dr.pogodin/react-native-fs", () => ({
  read: async (_uri: string, length: number, position: number) =>
    jest
      .requireActual<typeof import("node:fs")>("node:fs")
      .readFileSync(mockFile)
      .subarray(position, position + length)
      .toString("base64"),
}))

describe("the bundled dataset", () => {
  it("names its version after a day", async () => {
    const meta = await readMeta()

    expect(meta.version).toMatch(/^\d{8}\.\d+$/)
  })

  it("supports this version of the app", async () => {
    const meta = await readMeta()

    expect(meta.compatibleApps).toContain(version)
  })
})
