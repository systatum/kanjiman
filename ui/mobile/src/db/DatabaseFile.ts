import { exists, unlink } from "@dr.pogodin/react-native-fs"
import { open, type DB, type Scalar } from "@op-engineering/op-sqlite"
import type { AsyncRemoteCallback } from "drizzle-orm/sqlite-proxy"

// Recognizes a damaged file, and one that lost a table.
const DAMAGE = /malformed|not a database|no such table/i

// Holds changes that SQLite has not moved to the database file yet.
const LOG_ENDINGS = ["-wal", "-shm"]

/** Holds one database on the phone. Opens it on first use, since a damaged one fails. */
export class DatabaseFile {
  lastQueryAt = 0
  /** Counts how often the file was deleted, so that older work can tell and stop. */
  generation = 0
  /** Runs when a query finds damage, at most once until the file is deleted. */
  onDamage?: () => void

  private handle?: DB
  private isReady = false
  private isDamaged = false

  constructor(private readonly name: string) {}

  get connection(): DB {
    this.handle ??= open({ name: this.name })
    if (!this.isReady) {
      // Writes changes to a log first, so that reading and saving do not wait for each
      // other.
      this.handle.executeSync("PRAGMA journal_mode = WAL")
      // Waits until each change is safe on the disk, so that even a power cut loses
      // nothing.
      this.handle.executeSync("PRAGMA synchronous = FULL")
      // Refuses rows that point to nothing. SQLite only checks them if it is told to.
      this.handle.executeSync("PRAGMA foreign_keys = ON")
      this.isReady = true
    }
    return this.handle
  }

  /** Runs a query of drizzle, whose own driver for op-sqlite is broken. */
  execute: AsyncRemoteCallback = async (query, parameters, method) => {
    this.lastQueryAt = Date.now()
    const { rawRows } = await this.watch(() =>
      this.connection.executeRaw(query, parameters as Scalar[]),
    )
    this.lastQueryAt = Date.now()
    return { rows: method === "get" ? rawRows[0] : rawRows }
  }

  /** Runs all commands, or none of them if one fails. */
  async executeTogether(commands: [string, Scalar[]?][]): Promise<void> {
    await this.watch(() =>
      this.connection.executeBatch(commands as [string, Scalar[]][]),
    )
  }

  /** Deletes the database with everything in it. The next use creates an empty one. */
  async delete(): Promise<void> {
    this.handle ??= open({ name: this.name })
    const path = this.handle.getDbPath()
    this.handle.close()
    this.handle = undefined
    this.isReady = false
    this.isDamaged = false
    this.generation += 1
    for (const file of [path, ...LOG_ENDINGS.map((end) => path + end)]) {
      if (await exists(file)) {
        await unlink(file)
      }
    }
  }

  private async watch<Result>(run: () => Promise<Result>): Promise<Result> {
    const { generation } = this
    try {
      return await run()
    } catch (error) {
      const isCurrent = generation === this.generation
      if (isCurrent && !this.isDamaged && DAMAGE.test(String(error))) {
        this.isDamaged = true
        this.onDamage?.()
      }
      throw error
    }
  }
}
