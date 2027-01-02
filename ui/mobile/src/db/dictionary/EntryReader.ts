import { decodeUTF8 } from "@db/decodeUTF8"

/** Lists the sections to read, in the order of the document. */
const SECTIONS = ["kanji", "grammar", "words", "examples"]

// Every entry starts with one of these after its key. They contain plain quotes, which
// JSON never leaves inside a text, so they cannot be part of a sentence.
const ENTRY_STARTS = ['":{"id":', '":{"ja":']

const FIRST_CONTINUATION_BYTE = 0x80
const FIRST_LEAD_BYTE = 0xc0

/** Represents one member of a section, such as one word under words. */
export interface Entry {
  section: string
  key: string
  value: unknown
}

/** Tells whether a byte belongs to a character that an earlier byte starts. */
function isContinuation(byte: number): boolean {
  return byte >= FIRST_CONTINUATION_BYTE && byte < FIRST_LEAD_BYTE
}

/** Finds where the last character starts, which the next piece may complete. */
function findLastCharacter(bytes: Uint8Array): number {
  let start = bytes.length - 1
  while (start > 0 && isContinuation(bytes[start])) {
    start -= 1
  }
  return bytes[start] >= FIRST_LEAD_BYTE ? start : bytes.length
}

/**
 * Reads the dataset in pieces and returns the entries that are complete. Leaves the work
 * on single characters to native functions, since there are about 100 million of them.
 */
export class EntryReader {
  private bytes = new Uint8Array(0)
  private text = ""
  private sectionCount = 0

  push(piece: Uint8Array): Entry[] {
    this.text += this.decode(piece)
    const entries: Entry[] = []
    for (;;) {
      const start = `"${SECTIONS[this.sectionCount]}":{"`
      const position = this.text.indexOf(start)
      if (this.sectionCount === SECTIONS.length || position < 0) {
        break
      }
      // Ends before the bracket and the comma that close the section.
      entries.push(...this.parse(this.text.slice(0, position - 2)))
      this.text = this.text.slice(position + start.length - 1)
      this.sectionCount += 1
    }
    const lastEntry = this.findLastEntry()
    if (this.sectionCount > 0 && lastEntry > 0) {
      entries.push(...this.parse(this.text.slice(0, lastEntry - 1)))
      this.text = this.text.slice(lastEntry)
    }
    return entries
  }

  /** Returns the last entries. Throws when the document ended too early. */
  finish(): Entry[] {
    const isComplete = this.text.endsWith("}}}")
    if (this.sectionCount < SECTIONS.length || !isComplete) {
      throw new Error("The dataset is incomplete")
    }
    return this.parse(this.text.slice(0, -2))
  }

  private decode(piece: Uint8Array): string {
    const bytes = new Uint8Array(this.bytes.length + piece.length)
    bytes.set(this.bytes)
    bytes.set(piece, this.bytes.length)
    const end = findLastCharacter(bytes)
    this.bytes = bytes.slice(end)
    return decodeUTF8(bytes.slice(0, end))
  }

  /** Finds the key of the last entry, which may still be incomplete. */
  private findLastEntry(): number {
    const starts = ENTRY_STARTS.map((start) => this.text.lastIndexOf(start))
    const start = Math.max(...starts)
    return start < 0 ? start : this.text.lastIndexOf(',"', start) + 1
  }

  private parse(members: string): Entry[] {
    const section = SECTIONS[this.sectionCount - 1]
    if (!section) {
      return []
    }
    return Object.entries(JSON.parse(`{${members}}`)).map(([key, value]) => ({
      section,
      key,
      value,
    }))
  }
}
