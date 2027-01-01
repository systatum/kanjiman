import { Level, LevelSystem } from "@constants/levels"
import { RegistryKey } from "@constants/registry"
import { migrations, opsqlite } from "@db/driver"
import { runMigrations } from "@db/migrate"
import { repo } from "@db/repo"

// Needs a phone, and no migration reads the dataset.
jest.mock("@services/dataset", () => ({ readDataset: jest.fn() }))

const allMigrations = { ...migrations.migrations } as Record<string, string>

/** Brings the database to the state that an older version of the app left. */
async function installOlderApp(tags: string[]): Promise<void> {
  const bundled = migrations.migrations as Record<string, string>
  Object.keys(bundled)
    .filter((tag) => !tags.includes(tag))
    .forEach((tag) => delete bundled[tag])
  await runMigrations()
  Object.assign(bundled, allMigrations)
}

describe("runMigrations", () => {
  it("keeps the chosen tab and level when the systems become numbers", async () => {
    await installOlderApp(["m0000", "m0001"])
    await opsqlite.execute(
      "INSERT INTO registry (key, value) VALUES (?, ?), (?, ?)",
      [
        "active_level",
        JSON.stringify(Level.SCHOOL_3),
        "level_system",
        JSON.stringify("school"),
      ],
    )

    await runMigrations()

    const level = await repo.registry.get(RegistryKey.ACTIVE_LEVEL)
    const system = await repo.registry.get(RegistryKey.LEVEL_SYSTEM)
    expect(level).toBe(Level.SCHOOL_3)
    expect(system).toBe(LevelSystem.SCHOOL)
  })

  it("undoes a migration that fails halfway, and applies it the next time", async () => {
    const bundled = migrations.migrations as Record<string, string>
    const breakpoint = "--> statement-breakpoint"
    bundled.m9999 = `CREATE TABLE half (id integer);${breakpoint} not SQL`
    await expect(runMigrations()).rejects.toThrow()

    bundled.m9999 = "CREATE TABLE half (id integer);"
    await runMigrations()

    const { rows } = await opsqlite.execute("SELECT * FROM half")
    expect(rows).toEqual([])
    delete bundled.m9999
  })
})
