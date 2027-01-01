import { openDictionary } from "./dictionary"
import { runMigrations } from "./migrate"

/** Prepares both databases. The registry must exist before the dictionary opens. */
export async function openDatabases(): Promise<void> {
  await runMigrations()
  await openDictionary()
}
