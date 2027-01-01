import { open, type DB, type Scalar } from "@op-engineering/op-sqlite"
import type { AsyncRemoteCallback } from "drizzle-orm/sqlite-proxy"

/** Opens one database on the phone, and remembers when it was last asked something. */
export class DatabaseFile {
  readonly connection: DB
  lastQueryAt = 0

  constructor(name: string) {
    this.connection = open({ name })
    // Writes changes to a log first, so that reading and saving do not wait for each other.
    this.connection.executeSync("PRAGMA journal_mode = WAL")
    // Waits until each change is safe on the disk, so that even a power cut loses nothing.
    this.connection.executeSync("PRAGMA synchronous = FULL")
  }

  /** Runs a query of drizzle, whose own driver for op-sqlite is broken. */
  execute: AsyncRemoteCallback = async (query, parameters, method) => {
    this.lastQueryAt = Date.now()
    const { rawRows } = await this.connection.executeRaw(
      query,
      parameters as Scalar[],
    )
    this.lastQueryAt = Date.now()
    return { rows: method === "get" ? rawRows[0] : rawRows }
  }
}
