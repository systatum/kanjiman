import { sqliteTable, text } from "drizzle-orm/sqlite-core"

export const registry = sqliteTable("registry", {
  key: text().primaryKey(),
  value: text().notNull(),
})
