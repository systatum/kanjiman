import dictionaryMigrations from "../../drizzle/dictionary/migrations"
import learnerMigrations from "../../drizzle/learner/migrations"
import { fillDictionary } from "./dictionary"
import { dictionaryFile, learnerFile } from "./driver"
import { migrate } from "./migrate"

// Tells that deleting the dictionary would not help.
const IS_DISK_FULL = /disk is full/i

interface StartupEvents {
  /** Receives a number from 0 to 1, and only if the learner has to wait. */
  onProgress: (progress: number) => void
  /** Runs when the rare words and the examples are there too. */
  onComplete: () => void
}

// Tells that whoever opens the dictionary repairs it too.
let isOpening = false

async function openDictionary(events: StartupEvents): Promise<void> {
  isOpening = true
  try {
    await migrate(dictionaryFile, dictionaryMigrations.migrations)
    await fillDictionary(events.onProgress, events.onComplete)
  } finally {
    isOpening = false
  }
}

/** Deletes the dictionary and fills it again. Leaves the learner's data alone. */
export async function repairDictionary(events: StartupEvents): Promise<void> {
  events.onProgress(0)
  await dictionaryFile.delete()
  await openDictionary(events)
}

export async function openLearnerData(): Promise<void> {
  await migrate(learnerFile, learnerMigrations.migrations)
}

/** Opens the dictionary, and fills it if needed. Repairs one that does not open. */
export async function prepareDictionary(events: StartupEvents): Promise<void> {
  try {
    await openDictionary(events)
  } catch (error) {
    if (IS_DISK_FULL.test(String(error))) {
      throw error
    }
    await repairDictionary(events)
  }
}

/** Reports damage that a screen finds later. */
export function onDictionaryDamage(listener: () => void): () => void {
  dictionaryFile.onDamage = () => {
    if (!isOpening) {
      listener()
    }
  }
  return () => {
    dictionaryFile.onDamage = undefined
  }
}
