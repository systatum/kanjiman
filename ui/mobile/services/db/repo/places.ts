import { opsqlite } from "@db/driver"
import type { Level } from "@constants/levels"

/** Tells where an entry stands in the list that it was opened from. */
export interface ListPlace {
  /** Counts from 1. */
  position: number
  total: number
  previousId?: number
  nextId?: number
}

/**
 * Finds an entry and its neighbors in a list. The query must return the id and the
 * position of each entry, and take the level as its only parameter.
 */
export async function findPlace(
  listQuery: string,
  level: Level,
  id: number,
): Promise<ListPlace | undefined> {
  const result = await opsqlite.execute(
    `SELECT * FROM (
      SELECT id,
        ROW_NUMBER() OVER (ORDER BY position) AS position,
        COUNT(*) OVER () AS total,
        LAG(id) OVER (ORDER BY position) AS previousId,
        LEAD(id) OVER (ORDER BY position) AS nextId
      FROM (${listQuery})
    ) WHERE id = ?`,
    [level, id],
  )
  const [row] = result.rows
  if (!row) {
    return undefined
  }
  return {
    position: Number(row.position),
    total: Number(row.total),
    previousId: row.previousId === null ? undefined : Number(row.previousId),
    nextId: row.nextId === null ? undefined : Number(row.nextId),
  }
}
