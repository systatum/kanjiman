// Runs the queries on the SQLite of Node, since the real package is native.
const { DatabaseSync } = process.getBuiltinModule("node:sqlite")

type Scalar = string | number | null | boolean | ArrayBuffer

function toNative(values: Scalar[] = []) {
  return values.map((value) => {
    if (value instanceof ArrayBuffer) {
      return new Uint8Array(value)
    }
    return typeof value === "boolean" ? Number(value) : value
  })
}

export function open() {
  const database = new DatabaseSync(":memory:", {
    enableForeignKeyConstraints: false,
  })

  /** Names the columns c0, c1 and so on, since Node merges columns of one name. */
  function nameColumns(query: string): string {
    try {
      database.prepare(`WITH result(c0) AS (${query}) SELECT * FROM result`)
      return `WITH result(c0) AS (${query}) SELECT * FROM result`
    } catch (error) {
      const count = Number(/has (\d+) values/.exec(String(error))?.[1])
      if (!count) {
        return query
      }
      const names = Array.from({ length: count }, (_, index) => `c${index}`)
      return `WITH result(${names}) AS (${query}) SELECT * FROM result`
    }
  }

  const executeRawSync = (query: string, values?: Scalar[]) => ({
    rawRows: database
      .prepare(nameColumns(query))
      .all(...toNative(values))
      .map((row: object) => Object.values(row)),
  })

  return {
    getDbPath: () => "/memory",
    close: () => database.close(),
    executeSync: (query: string) => {
      database.exec(query)
    },
    executeRawSync,
    execute: async (query: string, values?: Scalar[]) => ({
      rows: database.prepare(query).all(...toNative(values)),
    }),
    executeRaw: async (query: string, values?: Scalar[]) =>
      executeRawSync(query, values),
    executeBatch: async (commands: [string, Scalar[]][]) => {
      database.exec("BEGIN")
      try {
        for (const [query, values] of commands) {
          database.prepare(query).run(...toNative(values))
        }
        database.exec("COMMIT")
      } catch (error) {
        database.exec("ROLLBACK")
        throw error
      }
    },
  }
}
