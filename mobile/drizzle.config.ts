import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  casing: "snake_case",
  // Despite the name, this is drizzle-kit's flag for bundling migrations as
  // an importable JS module (migrations.js) instead of runtime file reads —
  // required on RN regardless of using op-sqlite rather than Expo SQLite.
  driver: "expo",
})
