import dictionaryMigrations from "../../drizzle/dictionary/migrations"
import learnerMigrations from "../../drizzle/learner/migrations"
import type { DatabaseFile } from "./DatabaseFile"
import { dictionaryFile, learnerFile } from "./driver"

const MIGRATIONS_TABLE = "__kanjiman_migrations"

/**
 * Applies the migrations that this device has not run yet. Calls op-sqlite directly,
 * since the migrator of drizzle-orm does not work with it.
 */
export async function migrate(
  { connection }: DatabaseFile,
  migrationsByTag: Record<string, string>,
): Promise<void> {
  await connection.execute(
    `CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (tag TEXT PRIMARY KEY NOT NULL)`,
  )

  const applied = await connection.execute(
    `SELECT tag FROM ${MIGRATIONS_TABLE}`,
  )
  const appliedTags = new Set(
    (applied.rows as { tag: string }[]).map((row) => row.tag),
  )

  for (const [tag, migrationSQL] of Object.entries(migrationsByTag)) {
    if (appliedTags.has(tag)) {
      continue
    }

    // Saves the change together with its tag, so that no launch finds half of it.
    const statements = migrationSQL.split("--> statement-breakpoint")
    await connection.executeBatch([
      ...statements.map((statement): [string] => [statement]),
      [`INSERT INTO ${MIGRATIONS_TABLE} (tag) VALUES (?)`, [tag]],
    ])
  }
}

export async function runMigrations(): Promise<void> {
  await migrate(learnerFile, learnerMigrations.migrations)
  await migrate(dictionaryFile, dictionaryMigrations.migrations)
}
