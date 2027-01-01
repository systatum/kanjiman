import { defineConfig } from "drizzle-kit"

export default defineConfig({
  schema: "./services/db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  casing: "snake_case",
  // Bundles the migrations as a module, since the app cannot read files at runtime.
  driver: "expo",
})
