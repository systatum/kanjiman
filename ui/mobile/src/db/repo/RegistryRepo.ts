import { eq } from "drizzle-orm"
import { DEFAULT_REGISTRY, type RegistryValues } from "@constants/registry"
import { db } from "@db/driver"
import { registry } from "@db/schema"

class RegistryRepo {
  async get<Key extends keyof RegistryValues>(
    key: Key,
  ): Promise<RegistryValues[Key]> {
    const [row] = await db.select().from(registry).where(eq(registry.key, key))
    const saved = row?.value as RegistryValues[Key] | undefined
    return saved ?? DEFAULT_REGISTRY[key]
  }

  async set<Key extends keyof RegistryValues>(
    key: Key,
    value: RegistryValues[Key],
  ): Promise<void> {
    await db.insert(registry).values({ key, value }).onConflictDoUpdate({
      target: registry.key,
      set: { value },
    })
  }
}

export default new RegistryRepo()
