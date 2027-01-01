import { migrations, opsqlite } from "./driver"

const MIGRATIONS_TABLE = "__kanjiman_migrations"

// Widens the generated type, which only knows the exact migration names.
const migrationsByTag = migrations.migrations as Record<string, string>

/**
 * Applies the migrations that this device has not run yet. Calls op-sqlite directly,
 * since the migrator of drizzle-orm does not work with it.
 */
export async function runMigrations(): Promise<void> {
  await opsqlite.execute(
    `CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (tag TEXT PRIMARY KEY NOT NULL)`,
  )

  const applied = await opsqlite.execute(`SELECT tag FROM ${MIGRATIONS_TABLE}`)
  const appliedTags = new Set(
    (applied.rows as { tag: string }[]).map((row) => row.tag),
  )

  for (const [tag, migrationSQL] of Object.entries(migrationsByTag)) {
    if (appliedTags.has(tag)) {
      continue
    }

    const statements = migrationSQL.split("--> statement-breakpoint")
    for (const statement of statements) {
      await opsqlite.execute(statement)
    }
    await opsqlite.execute(`INSERT INTO ${MIGRATIONS_TABLE} (tag) VALUES (?)`, [
      tag,
    ])
  }
}
