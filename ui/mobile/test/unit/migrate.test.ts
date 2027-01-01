import dictionaryMigrations from "../../drizzle/dictionary/migrations"
import { DictionaryStage } from "@constants/dictionary"
import { RegistryKey } from "@constants/registry"
import { DatabaseFile } from "@db/DatabaseFile"
import { dictionaryFile } from "@db/driver"
import { migrate, runMigrations } from "@db/migrate"
import { dictionaryRegistry } from "@db/repo/RegistryRepo"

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
})

describe("runMigrations", () => {
  it("keeps the dictionary of an app that had everything in one file", async () => {
    const { m0000, m0001, m0002 } = dictionaryMigrations.migrations
    await migrate(dictionaryFile, { m0000, m0001, m0002 })
    const state = { stage: DictionaryStage.COMPLETE, version: "2027" }
    await dictionaryFile.connection.execute(
      "INSERT INTO registry (key, value) VALUES (?, ?)",
      [RegistryKey.DICT_STAGE, JSON.stringify(state)],
    )

    await runMigrations()

    const saved = await dictionaryRegistry.get(RegistryKey.DICT_STAGE)
    expect(saved).toEqual(state)
  })
})
