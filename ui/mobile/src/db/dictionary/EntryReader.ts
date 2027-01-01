const QUOTE = 0x22
const BACKSLASH = 0x5c
const OPEN_BRACE = 0x7b
const CLOSE_BRACE = 0x7d
const OPEN_BRACKET = 0x5b
const CLOSE_BRACKET = 0x5d

const FIRST_NON_ASCII = 0x80
const FIRST_LEAD_BYTE = 0xc0
const FIRST_LEAD_OF_THREE = 0xe0
const FIRST_LEAD_OF_FOUR = 0xf0
const FIRST_ASTRAL = 0x10000

// Keeps the argument list of one call within what the engine allows.
const UNITS_PER_CALL = 8192

const SECTION_DEPTH = 1
const ENTRY_DEPTH = 2

/** Represents one member of a top level object, such as one word under words. */
export interface Entry {
  section: string
  key: string
  value: unknown
}

/**
 * Reads a JSON document that arrives in pieces and returns each entry once it is
 * complete. Decodes the text too, since the phone has no decoder of its own.
 */
export class EntryReader {
  private units = new Uint16Array(1024 * 1024)
  private length = 0
  private depth = 0
  private isInString = false
  private isEscaped = false
  private stringStart = 0
  private stringEnd = 0
  private codePoint = 0
  private bytesLeft = 0
  private section = ""
  private entryStart = 0

  push(bytes: Uint8Array): Entry[] {
    this.reserve(bytes.length)
    const ends: { section: string; start: number; end: number }[] = []
    for (let index = 0; index < bytes.length; index += 1) {
      const byte = bytes[index]
      if (byte >= FIRST_NON_ASCII) {
        this.decode(byte)
        continue
      }
      this.units[this.length] = byte
      this.length += 1
      if (this.isInString) {
        this.readInsideString(byte)
      } else if (byte === QUOTE) {
        this.isInString = true
        this.stringStart = this.length - 1
      } else if (byte === OPEN_BRACE || byte === OPEN_BRACKET) {
        this.open()
      } else if (byte === CLOSE_BRACE || byte === CLOSE_BRACKET) {
        this.depth -= 1
        if (this.depth === ENTRY_DEPTH) {
          const { section, entryStart: start, length: end } = this
          ends.push({ section, start, end })
        }
      }
    }
    return this.takeEntries(ends)
  }

  private readInsideString(byte: number): void {
    if (this.isEscaped) {
      this.isEscaped = false
    } else if (byte === BACKSLASH) {
      this.isEscaped = true
    } else if (byte === QUOTE) {
      this.isInString = false
      this.stringEnd = this.length
    }
  }

  private open(): void {
    if (this.depth === SECTION_DEPTH) {
      this.section = this.getText(this.stringStart + 1, this.stringEnd - 1)
    } else if (this.depth === ENTRY_DEPTH) {
      // Starts at the key, which is the last string before the value.
      this.entryStart = this.stringStart
    }
    this.depth += 1
  }

  /* eslint-disable no-bitwise */
  private decode(byte: number): void {
    if (byte >= FIRST_LEAD_OF_FOUR) {
      this.codePoint = byte & 0x07
      this.bytesLeft = 3
    } else if (byte >= FIRST_LEAD_OF_THREE) {
      this.codePoint = byte & 0x0f
      this.bytesLeft = 2
    } else if (byte >= FIRST_LEAD_BYTE) {
      this.codePoint = byte & 0x1f
      this.bytesLeft = 1
    } else {
      this.codePoint = (this.codePoint << 6) | (byte & 0x3f)
      this.bytesLeft -= 1
      if (this.bytesLeft === 0) {
        this.append(this.codePoint)
      }
    }
  }

  private append(codePoint: number): void {
    if (codePoint < FIRST_ASTRAL) {
      this.units[this.length] = codePoint
      this.length += 1
      return
    }
    const offset = codePoint - FIRST_ASTRAL
    this.units[this.length] = 0xd800 + (offset >> 10)
    this.units[this.length + 1] = 0xdc00 + (offset & 0x3ff)
    this.length += 2
  }
  /* eslint-enable no-bitwise */

  private getText(start: number, end: number): string {
    let text = ""
    for (let from = start; from < end; from += UNITS_PER_CALL) {
      const part = this.units.subarray(
        from,
        Math.min(from + UNITS_PER_CALL, end),
      )
      text += String.fromCharCode(...part)
    }
    return text
  }

  private takeEntries(
    ends: { section: string; start: number; end: number }[],
  ): Entry[] {
    const last = ends.at(-1)
    if (!last) {
      return []
    }
    const entries = ends.map(({ section, start, end }) => {
      const member = JSON.parse(`{${this.getText(start, end)}}`)
      const [[key, value]] = Object.entries(member)
      return { section, key, value }
    })
    // Keeps only the start of the next entry.
    this.units.copyWithin(0, last.end, this.length)
    this.length -= last.end
    this.stringStart -= last.end
    this.stringEnd -= last.end
    this.entryStart -= last.end
    return entries
  }

  private reserve(count: number): void {
    const needed = this.length + count
    if (needed <= this.units.length) {
      return
    }
    const larger = new Uint16Array(needed * 2)
    larger.set(this.units.subarray(0, this.length))
    this.units = larger
  }
}
