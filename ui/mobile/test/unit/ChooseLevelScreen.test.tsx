import { fireEvent } from "@testing-library/react-native"
import { Level, LevelSystem } from "@constants/levels"
import { RegistryKey } from "@constants/registry"
import type { LevelRecord } from "@constants/records/LevelRecord"
import { repo } from "@db/repo"
import { flush, renderScreens } from "@test/unit/tools/screen"

jest.mock("@db/repo")

const jlptLevels: LevelRecord[] = [
  {
    level: Level.JLPT_N5,
    name: "N5",
    title: "JLPT N5",
    kanjiCount: 80,
    sampleKanji: "人一大日出",
  },
  {
    level: Level.JLPT_N1,
    name: "N1",
    title: "JLPT N1",
    kanjiCount: 1232,
    sampleKanji: "結第保士張",
  },
]

const schoolLevels: LevelRecord[] = [
  {
    level: Level.SCHOOL_1,
    name: "Year 1",
    title: "School Year 1",
    kanjiCount: 80,
    sampleKanji: "人一大日出",
  },
]

const levelsBySystem = {
  [LevelSystem.JLPT]: jlptLevels,
  [LevelSystem.SCHOOL]: schoolLevels,
}

beforeEach(() => {
  jest.clearAllMocks()
  jest
    .mocked(repo.levels.findBySystem)
    .mockImplementation(async (system) => levelsBySystem[system])
})

describe("ChooseLevelScreen", () => {
  it("lists the levels with their samples and number of kanji", async () => {
    const screen = await renderScreens({ name: "ChooseLevel" })

    expect(screen.getByText("N5")).toBeTruthy()
    expect(screen.getByText("結第保士張")).toBeTruthy()
    expect(screen.getByText("1,232 kanji")).toBeTruthy()
  })

  it("switches the list without changing the active level", async () => {
    const screen = await renderScreens({ name: "ChooseLevel" })

    fireEvent.press(screen.getByLabelText("School year"))
    await flush()

    expect(screen.getByText("Year 1")).toBeTruthy()
    expect(repo.registry.set).toHaveBeenCalledWith(
      RegistryKey.LEVEL_SYSTEM,
      LevelSystem.SCHOOL,
    )
    expect(repo.registry.set).not.toHaveBeenCalledWith(
      RegistryKey.ACTIVE_LEVEL,
      expect.anything(),
    )
  })

  it("makes a tapped level the active one and opens it", async () => {
    const screen = await renderScreens({ name: "ChooseLevel" })

    fireEvent.press(screen.getByLabelText("JLPT N1, 1,232 kanji"))
    await flush()

    expect(repo.registry.set).toHaveBeenCalledWith(
      RegistryKey.ACTIVE_LEVEL,
      Level.JLPT_N1,
    )
    expect(screen.getByText("JLPT N1")).toBeTruthy()

    fireEvent.press(screen.getByLabelText("Back"))
    await flush()
    const row = screen.getByLabelText("JLPT N1, 1,232 kanji")
    expect(row.props.accessibilityState.selected).toBe(true)
  })
})
