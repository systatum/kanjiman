import { DictionaryStage } from "@constants/dictionary"
import { RegistryKey } from "@constants/registry"
import { decodeUTF8 } from "@db/decodeUTF8"
import { dictionaryFile, waitUntilQuiet } from "@db/driver"
import dictionary from "@db/repo/DictionaryRepo"
import { dictionaryRegistry } from "@db/repo/RegistryRepo"
import { readDataset, readDatasetStart } from "@services/dataset"
import { version as APP_VERSION } from "../../../app.json"
import type { DatasetMeta } from "./dataset"
import { DictionaryRows } from "./DictionaryRows"
import { EntryReader } from "./EntryReader"

// Increase this when the app turns the same dataset into other rows than before.
const ROWS_VERSION = 3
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

/** Reads what the bundled dataset says about itself, without unpacking the rest. */
export async function readMeta(): Promise<DatasetMeta> {
  const start = decodeUTF8(await readDatasetStart())
  const end = start.indexOf(',"kanji":{"')
  return JSON.parse(`${start.slice(0, end)}}`).meta
}

async function markStage(
  stage: DictionaryStage,
  version: string,
): Promise<void> {
  await dictionaryRegistry.set(RegistryKey.DICT_STAGE, { stage, version })
}

/** Reads the whole dataset, and reports when the words of all levels are saved. */
async function addDataset(
  version: string,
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
      await markStage(DictionaryStage.CORE_READY, version)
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
  await markStage(DictionaryStage.COMPLETE, version)
}

/**
 * Fills the dictionary from the bundled dataset on the first launch, and again when the
 * app brings a new one. Resolves once the kanji and the words of all levels are there.
 * Adds rare words and examples after that, and then calls onComplete. Continues at the
 * next launch if the app is closed before. Keeps the dictionary as it is when the dataset
 * is not made for this version of the app.
 */
export async function fillDictionary(
  onProgress: (progress: number) => void,
  onComplete: () => void = () => {},
): Promise<void> {
  const filled = await dictionaryRegistry.get(RegistryKey.DICT_STAGE)
  const { stage } = filled
  const meta = await readMeta()
  if (!meta.compatibleApps.includes(APP_VERSION)) {
    if (stage >= DictionaryStage.CORE_READY) {
      return
    }
    throw new Error(`Dataset ${meta.version} does not support ${APP_VERSION}`)
  }
  const version = `${meta.version}/${ROWS_VERSION}`
  const isCurrent = filled.version === version
  if (isCurrent && stage === DictionaryStage.COMPLETE) {
    return
  }
  if (!isCurrent) {
    onProgress(0)
    await dictionary.clear()
    await markStage(DictionaryStage.STARTED, version)
  }

  const isCoreSaved = isCurrent && stage === DictionaryStage.CORE_READY
  await new Promise<void>((resolve, reject) => {
    addDataset(version, isCoreSaved, onProgress, resolve).then(() => {
      resolve()
      onComplete()
    }, reject)
    if (isCoreSaved) {
      resolve()
    }
  })
}
