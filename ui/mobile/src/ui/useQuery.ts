import { useEffect, useState, type DependencyList } from "react"
import { useDictionaryUpdates } from "./dictionaryUpdates"

/**
 * Loads a value from the database and again whenever a dependency or the
 * dictionary changes. Returns undefined until the first value arrives, and keeps the old
 * one while reloading.
 */
export function useQuery<Value>(
  load: () => Promise<Value>,
  dependencies: DependencyList,
): Value | undefined {
  const [value, setValue] = useState<Value>()
  const updates = useDictionaryUpdates()

  useEffect(() => {
    let isCurrent = true
    load().then((loaded) => {
      // Ignores an answer that a newer request has overtaken.
      if (isCurrent) {
        setValue(() => loaded)
      }
    })
    return () => {
      isCurrent = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencies, updates])

  return value
}
