import { moveAssetsDatabase, open } from "@op-engineering/op-sqlite"
import migrations from "../../drizzle/migrations"

const DICTIONARY_FILE = "dictionary.db"

export const opsqlite = open({ name: "user.db" })

export { migrations }

/** Copies the bundled dictionary over the installed one. */
export async function installDictionary(): Promise<void> {
  const isInstalled = await moveAssetsDatabase({
    filename: DICTIONARY_FILE,
    overwrite: true,
  })
  if (!isInstalled) {
    throw new Error("The dictionary could not be copied to the device")
  }
}

/** Lets one query read both the dictionary and the learner's own data. */
export function attachDictionary(): void {
  opsqlite.attach({
    secondaryDbFileName: DICTIONARY_FILE,
    alias: "dictionary",
  })
}
