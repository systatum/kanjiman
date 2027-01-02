import { drizzle, type AsyncRemoteCallback } from "drizzle-orm/sqlite-proxy"

type RemoteMethod = Parameters<AsyncRemoteCallback>[2]

/** Creates the ORM on top of a function that runs one query and returns plain rows. */
export function createOrm<Schema extends Record<string, unknown>>(
  execute: AsyncRemoteCallback,
  schema: Schema,
) {
  const executeAll = async (
    queries: { sql: string; params: unknown[]; method: RemoteMethod }[],
  ) => {
    const results: { rows: any[] }[] = []
    for (const query of queries) {
      const result = await execute(query.sql, query.params, query.method)
      results.push({ rows: result.rows ?? [] })
    }
    return results
  }
  // Passes both functions, since drizzle ignores the casing with only one of them.
  return drizzle(execute, executeAll, {
    schema,
    casing: "snake_case",
  })
}
