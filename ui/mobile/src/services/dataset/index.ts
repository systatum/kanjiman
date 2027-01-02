import {
  copyFileRes,
  DocumentDirectoryPath,
  read,
  stat,
  unlink,
} from "@dr.pogodin/react-native-fs"
import { Decompress } from "fzstd"

// Gradle packs the dataset under this name, since a resource cannot have two dots.
const RESOURCE = "kanjiman.zst"
const RESOURCE_URI = "android.resource://com.systatum.kanjiman/raw/kanjiman"
// Keeps each piece of work short, so that the app reacts to touches in between.
const CHUNK_SIZE = 64 * 1024

export interface DatasetChunk {
  bytes: Uint8Array
  /** Tells how much of the file is read, from 0 to 1. */
  progress: number
}

function decodeBase64(text: string): Uint8Array {
  const characters = atob(text)
  const bytes = new Uint8Array(characters.length)
  for (let index = 0; index < characters.length; index += 1) {
    bytes[index] = characters.charCodeAt(index)
  }
  return bytes
}

/** Unpacks only the start of the bundled dataset, which takes a few milliseconds. */
export async function readDatasetStart(): Promise<Uint8Array> {
  const content = await read(RESOURCE_URI, CHUNK_SIZE, 0, "base64")
  const unpacked: Uint8Array[] = []
  const decompressor = new Decompress((bytes) => unpacked.push(bytes))
  decompressor.push(decodeBase64(content))
  return unpacked[0].slice()
}

/** Unpacks the bundled dataset in pieces, since all of it would not fit in memory. */
export async function* readDataset(): AsyncGenerator<DatasetChunk> {
  // Copies the file first, since a resource has no size to ask for.
  const path = `${DocumentDirectoryPath}/${RESOURCE}`
  await copyFileRes(RESOURCE, path)
  const size = Number((await stat(path)).size)
  let unpacked: Uint8Array[] = []
  const decompressor = new Decompress((bytes) => unpacked.push(bytes))
  for (let position = 0; position < size; position += CHUNK_SIZE) {
    const end = Math.min(position + CHUNK_SIZE, size)
    const content = await read(path, end - position, position, "base64")
    decompressor.push(decodeBase64(content), end === size)
    const progress = end / size
    for (const bytes of unpacked) {
      yield { bytes, progress }
    }
    unpacked = []
  }
  await unlink(path)
}
