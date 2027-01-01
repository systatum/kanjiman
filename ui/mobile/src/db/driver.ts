import { DatabaseFile } from "./DatabaseFile"
import { createOrm } from "./orm"
import * as dictionarySchema from "./schema/dictionary"
import * as learnerSchema from "./schema/learner"

/** Holds the dataset, which the app can fill again at any time. */
export const dictionaryFile = new DatabaseFile("kanjiman.db")
/** Holds the data of the learner, apart from what a repair may delete. */
export const learnerFile = new DatabaseFile("learner.db")

export const db = createOrm(dictionaryFile.execute, dictionarySchema)
export const learnerDB = createOrm(learnerFile.execute, learnerSchema)

// Outlasts the gaps between the queries of one screen.
const QUIET_TIME = 250

/** Waits until no screen is reading, so that work in the background never slows one. */
export async function waitUntilQuiet(): Promise<void> {
  for (;;) {
    const wait = dictionaryFile.lastQueryAt + QUIET_TIME - Date.now()
    if (wait <= 0) {
      return
    }
    await new Promise<void>((resolve) => setTimeout(resolve, wait))
  }
}
