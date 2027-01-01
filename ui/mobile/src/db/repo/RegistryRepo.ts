import { eq } from "drizzle-orm"
import type { SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy"
import {
  DEFAULT_REGISTRY,
  type DictionaryKey,
  type LearnerKey,
  type RegistryValues,
} from "@constants/registry"
import { db, learnerDB } from "@db/driver"
import { registry } from "@db/schema/registry"

/** Reads and saves the single values of one database file. */
class RegistryRepo<Keys extends keyof RegistryValues> {
  constructor(
    private readonly file: Pick<
      SqliteRemoteDatabase<Record<string, unknown>>,
      "select" | "insert"
    >,
  ) {}

  async get<Key extends Keys>(key: Key): Promise<RegistryValues[Key]> {
    const [row] = await this.file
      .select()
      .from(registry)
      .where(eq(registry.key, key))
    const saved = row?.value as RegistryValues[Key] | undefined
    return saved ?? DEFAULT_REGISTRY[key]
  }

  async set<Key extends Keys>(
    key: Key,
    value: RegistryValues[Key],
  ): Promise<void> {
    await this.file.insert(registry).values({ key, value }).onConflictDoUpdate({
      target: registry.key,
      set: { value },
    })
  }
}

export const dictionaryRegistry = new RegistryRepo<DictionaryKey>(db)
export const learnerRegistry = new RegistryRepo<LearnerKey>(learnerDB)
