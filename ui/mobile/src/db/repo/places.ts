/** Tells where an entry stands in the list that it was opened from. */
export interface ListPlace {
  /** Counts from 1. */
  position: number
  total: number
  previousId?: number
  nextId?: number
}

/** Finds an entry and its neighbors in an ordered list, if the entry is in it. */
export function findPlaceInList(
  list: { id: number }[],
  id: number,
): ListPlace | undefined {
  const index = list.findIndex((entry) => entry.id === id)
  if (index < 0) {
    return undefined
  }
  return {
    position: index + 1,
    total: list.length,
    previousId: list[index - 1]?.id,
    nextId: list[index + 1]?.id,
  }
}
