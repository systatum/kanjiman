import { useSyncExternalStore } from "react"

const listeners = new Set<() => void>()
let updateCount = 0

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Lets every screen load its content again, after rows were added to the dictionary. */
export function announceDictionaryUpdate(): void {
  updateCount += 1
  listeners.forEach((listener) => listener())
}

/** Returns a number that changes whenever the dictionary has new rows. */
export function useDictionaryUpdates(): number {
  return useSyncExternalStore(subscribe, () => updateCount)
}
