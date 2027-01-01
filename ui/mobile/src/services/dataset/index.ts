import {
  copyFileAssets,
  DocumentDirectoryPath,
  read,
  stat,
  unlink,
} from "@dr.pogodin/react-native-fs"
import { Decompress } from "fzstd"

const ASSET = "kanjiman.json.zst"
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

/** Unpacks the bundled dataset in pieces, since all of it would not fit in memory. */
export async function* readDataset(): AsyncGenerator<DatasetChunk> {
  // Copies the file first, since an asset cannot be read in pieces.
  const path = `${DocumentDirectoryPath}/${ASSET}`
  await copyFileAssets(ASSET, path)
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
