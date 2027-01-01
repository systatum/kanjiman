import { DictionaryStage } from "@constants/dictionary"
import { RegistryKey } from "@constants/registry"
import dictionary from "@db/repo/DictionaryRepo"
import registry from "@db/repo/RegistryRepo"
import { readDataset } from "@services/dataset"
import { DICTIONARY_VERSION } from "./dataset"
import { DictionaryRows } from "./DictionaryRows"
import { EntryReader } from "./EntryReader"

const ROWS_PER_BATCH = 20_000
// Leaves room in the progress for the rows that wait until everything is read.
const READING_SHARE = 0.9

async function markStage(stage: DictionaryStage): Promise<void> {
  const version = DICTIONARY_VERSION
  await registry.set(RegistryKey.DICT_STAGE, { stage, version })
}

/**
 * Fills the dictionary from the bundled dataset on the first launch. Continues where an
 * interrupted launch stopped, and starts over when the app brings a new dataset.
 */
export async function prepareDictionary(
  onProgress: (progress: number) => void,
): Promise<void> {
  const { stage, version } = await registry.get(RegistryKey.DICT_STAGE)
  const isCurrent = version === DICTIONARY_VERSION
  if (isCurrent && stage === DictionaryStage.COMPLETE) {
    return
  }
  onProgress(0)
  if (!isCurrent) {
    await dictionary.clear()
    await markStage(DictionaryStage.STARTED)
  }

  const reader = new EntryReader()
  const rows = new DictionaryRows()
  // Saves one batch while the next one is being read.
  let saving = Promise.resolve()
  const saveFullBatch = async (count: number) => {
    if (count >= ROWS_PER_BATCH) {
      await saving
      saving = dictionary.add(rows.take())
    }
  }
  for await (const { bytes, progress } of readDataset()) {
    reader.push(bytes).forEach((entry) => rows.addEntry(entry))
    await saveFullBatch(rows.count)
    onProgress(progress * READING_SHARE)
  }
  reader.finish().forEach((entry) => rows.addEntry(entry))
  for (const count of rows.finish()) {
    await saveFullBatch(count)
  }
  const coreIds = rows.addUncoveredReadings()
  await saving
  await dictionary.add(rows.take())
  await dictionary.markCore(coreIds)
  await markStage(DictionaryStage.COMPLETE)
}
