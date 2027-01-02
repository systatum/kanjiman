import dictionaryMigrations from "../../drizzle/dictionary/migrations"
import { DictionaryStage } from "@constants/dictionary"
import { RegistryKey } from "@constants/registry"
import { DatabaseFile } from "@db/DatabaseFile"
import { dictionaryFile } from "@db/driver"
import { migrate } from "@db/migrate"
import { dictionaryRegistry } from "@db/repo/RegistryRepo"

/** Installs an app that filled its dictionary before a migration was there. */
async function installFilledApp(migrations: Record<string, string>) {
  await dictionaryFile.delete()
  await migrate(dictionaryFile, migrations)
  const state = { stage: DictionaryStage.COMPLETE, version: "2027" }
  await dictionaryRegistry.set(RegistryKey.DICT_STAGE, state)
  return state
}

describe("migrate", () => {
  it("undoes a migration that fails halfway, and applies it the next time", async () => {
    const file = new DatabaseFile("test.db")
    const change = "CREATE TABLE words (id integer);"
    const broken = `${change}--> statement-breakpoint not SQL`
    await expect(migrate(file, { m0000: broken })).rejects.toThrow()

    await migrate(file, { m0000: change })

    const { rows } = await file.connection.execute("SELECT * FROM words")
    expect(rows).toEqual([])
  })

  it("keeps the dictionary of an app that had everything in one file", async () => {
    const { m0000, m0001, m0002, m0003 } = dictionaryMigrations.migrations
    const state = await installFilledApp({ m0000, m0001, m0002 })

    await migrate(dictionaryFile, { m0000, m0001, m0002, m0003 })

    const saved = await dictionaryRegistry.get(RegistryKey.DICT_STAGE)
    expect(saved).toEqual(state)
  })

  it("fills the dictionary again when it gets its grammar", async () => {
    const { m0000, m0001, m0002, m0003, m0004 } =
      dictionaryMigrations.migrations
    const earlier = { m0000, m0001, m0002, m0003 }
    await installFilledApp(earlier)

    await migrate(dictionaryFile, { ...earlier, m0004 })

    const { stage } = await dictionaryRegistry.get(RegistryKey.DICT_STAGE)
    expect(stage).toBe(DictionaryStage.EMPTY)
  })

  it("fills the dictionary again when its examples get their readings", async () => {
    const { m0005, ...earlier } = dictionaryMigrations.migrations
    await installFilledApp(earlier)

    await migrate(dictionaryFile, { ...earlier, m0005 })

    const { stage } = await dictionaryRegistry.get(RegistryKey.DICT_STAGE)
    expect(stage).toBe(DictionaryStage.EMPTY)
  })
})
