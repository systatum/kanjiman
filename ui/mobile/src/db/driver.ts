import { open, type Scalar } from "@op-engineering/op-sqlite"
import migrations from "../../drizzle/migrations"
import { createOrm } from "./orm"

export const opsqlite = open({ name: "kanjiman.db" })

// Writes changes to a log first, so that reading and saving do not wait for each other.
opsqlite.executeSync("PRAGMA journal_mode = WAL")
// Waits until each change is safe on the disk, so that even a power cut loses nothing.
opsqlite.executeSync("PRAGMA synchronous = FULL")

/** Runs typed queries. Uses a proxy, since the op-sqlite driver of drizzle is broken. */
export const db = createOrm(async (query, parameters, method) => {
  const { rawRows } = await opsqlite.executeRaw(query, parameters as Scalar[])
  return { rows: method === "get" ? rawRows[0] : rawRows }
})

export { migrations }
