import { DictionaryStage } from "@constants/dictionary"
import { RegistryKey } from "@constants/registry"
import { dictionaryFile, waitUntilQuiet } from "@db/driver"
import dictionary from "@db/repo/DictionaryRepo"
import { dictionaryRegistry } from "@db/repo/RegistryRepo"
import { readDataset } from "@services/dataset"
import { DICTIONARY_VERSION } from "./dataset"
import { DictionaryRows } from "./DictionaryRows"
import { EntryReader } from "./EntryReader"

const ROWS_PER_BATCH = 20_000
// Tells how much of the file holds the kanji and the words of the levels, measured once.
const CORE_SHARE = 0.3

/** Saves rows in the background, one batch at a time, while the next ones are built. */
class Saver {
  private saving = Promise.resolve()
  private readonly generation = dictionaryFile.generation

  constructor(
    private readonly rows: DictionaryRows,
    private readonly isInBackground: () => boolean,
  ) {}

  async save(): Promise<void> {
    await this.saving
    if (this.isInBackground()) {
      await waitUntilQuiet()
    }
    this.checkFile()
    this.saving = dictionary.add(this.rows.take())
  }

  /** Stops if a repair has deleted the file, since another run fills the new one. */
  checkFile(): void {
    if (dictionaryFile.generation !== this.generation) {
      throw new Error("The dictionary was deleted while it was being filled")
    }
  }

  async saveFullBatch(): Promise<void> {
    if (this.rows.count >= ROWS_PER_BATCH) {
      await this.save()
    }
  }

  async saveAll(): Promise<void> {
    await this.save()
    await this.saving
  }
}

async function markStage(stage: DictionaryStage): Promise<void> {
  const version = DICTIONARY_VERSION
  await dictionaryRegistry.set(RegistryKey.DICT_STAGE, { stage, version })
}

/** Reads the whole dataset, and reports when the words of all levels are saved. */
async function fillDictionary(
  isCoreSaved: boolean,
  onProgress: (progress: number) => void,
  onCoreReady: () => void,
): Promise<void> {
  const reader = new EntryReader()
  const rows = new DictionaryRows()
  let isCoreReady = isCoreSaved
  const saver = new Saver(rows, () => isCoreReady)
  const linkKanji = async () => {
    const steps = rows.linkKanji()
    while (!steps.next().done) {
      await saver.saveFullBatch()
    }
    await saver.saveAll()
  }
  for await (const { bytes, progress } of readDataset()) {
    if (isCoreReady) {
      await waitUntilQuiet()
    }
    reader.push(bytes).forEach((entry) => rows.addEntry(entry))
    await saver.saveFullBatch()
    if (isCoreReady) {
      continue
    }
    onProgress(Math.min(progress / CORE_SHARE, 1))
    if (rows.hasAllCoreWords) {
      await linkKanji()
      saver.checkFile()
      await markStage(DictionaryStage.CORE_READY)
      isCoreReady = true
      onCoreReady()
    }
  }
  reader.finish().forEach((entry) => rows.addEntry(entry))
  await linkKanji()
  const coreIds = rows.addUncoveredReadings()
  await saver.saveAll()
  saver.checkFile()
  await dictionary.markCore(coreIds)
  saver.checkFile()
  await markStage(DictionaryStage.COMPLETE)
}

/**
 * Fills the dictionary from the bundled dataset on the first launch, and again when the
 * app brings a new one. Resolves once the kanji and the words of all levels are there.
 * Adds rare words and examples after that, and then calls onComplete. Continues at the
 * next launch if the app is closed before.
 */
export async function prepareDictionary(
  onProgress: (progress: number) => void,
  onComplete: () => void = () => {},
): Promise<void> {
  const { stage, version } = await dictionaryRegistry.get(
    RegistryKey.DICT_STAGE,
  )
  const isCurrent = version === DICTIONARY_VERSION
  if (isCurrent && stage === DictionaryStage.COMPLETE) {
    return
  }
  if (!isCurrent) {
    onProgress(0)
    await dictionary.clear()
    await markStage(DictionaryStage.STARTED)
  }

  const isCoreSaved = isCurrent && stage === DictionaryStage.CORE_READY
  await new Promise<void>((resolve, reject) => {
    fillDictionary(isCoreSaved, onProgress, resolve).then(() => {
      resolve()
      onComplete()
    }, reject)
    if (isCoreSaved) {
      resolve()
    }
  })
}
