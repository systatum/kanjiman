import { open, type Scalar } from "@op-engineering/op-sqlite"
import migrations from "../../drizzle/migrations"
import { createOrm } from "./orm"

export const opsqlite = open({ name: "kanjiman.db" })

/** Runs typed queries. Uses a proxy, since the op-sqlite driver of drizzle is broken. */
export const db = createOrm(async (query, parameters, method) => {
  const { rawRows } = await opsqlite.executeRaw(query, parameters as Scalar[])
  return { rows: method === "get" ? rawRows[0] : rawRows }
})

export { migrations }
