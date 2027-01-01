import { open, type Scalar } from "@op-engineering/op-sqlite"
import migrations from "../../drizzle/migrations"
import { createOrm } from "./orm"

export const opsqlite = open({ name: "kanjiman.db" })

// Writes changes to a log first, so that reading and saving do not wait for each other.
opsqlite.executeSync("PRAGMA journal_mode = WAL")
// Waits until each change is safe on the disk, so that even a power cut loses nothing.
opsqlite.executeSync("PRAGMA synchronous = FULL")

// Outlasts the gaps between the queries of one screen.
const QUIET_TIME = 250

let lastQueryAt = 0

/** Waits until no screen is reading, so that work in the background never slows one. */
export async function waitUntilQuiet(): Promise<void> {
  for (;;) {
    const wait = lastQueryAt + QUIET_TIME - Date.now()
    if (wait <= 0) {
      return
    }
    await new Promise<void>((resolve) => setTimeout(resolve, wait))
  }
}

/** Runs typed queries. Uses a proxy, since the op-sqlite driver of drizzle is broken. */
export const db = createOrm(async (query, parameters, method) => {
  lastQueryAt = Date.now()
  const { rawRows } = await opsqlite.executeRaw(query, parameters as Scalar[])
  lastQueryAt = Date.now()
  return { rows: method === "get" ? rawRows[0] : rawRows }
})

export { migrations }
