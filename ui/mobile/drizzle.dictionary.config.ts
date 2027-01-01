import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./src/db/schema/dictionary.ts",
  out: "./drizzle/dictionary",
  dialect: "sqlite",
  casing: "snake_case",
  // Bundles the migrations as a module, since the app cannot read files at runtime.
  driver: "expo",
})
