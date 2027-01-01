import { sqliteTable, text } from "drizzle-orm/sqlite-core"

/** Remembers single values about the database file that it is in. Each file has one. */
export const registry = sqliteTable("registry", {
  key: text().primaryKey(),
  value: text({ mode: "json" }).notNull(),
})
