import { opsqlite } from "@db/driver"
import { DEFAULT_REGISTRY, type RegistryValues } from "@constants/registry"

class RegistryRepo {
  async get<Key extends keyof RegistryValues>(
    key: Key,
  ): Promise<RegistryValues[Key]> {
    const result = await opsqlite.execute(
      "SELECT value FROM registry WHERE key = ?",
      [key],
    )
    const [row] = result.rows
    return row ? JSON.parse(String(row.value)) : DEFAULT_REGISTRY[key]
  }

  async set<Key extends keyof RegistryValues>(
    key: Key,
    value: RegistryValues[Key],
  ): Promise<void> {
    await opsqlite.execute(
      `INSERT INTO registry (key, value) VALUES (?, ?)
      ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
      [key, JSON.stringify(value)],
    )
  }
}

export default new RegistryRepo()
