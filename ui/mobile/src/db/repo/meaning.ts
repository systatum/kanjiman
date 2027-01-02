import type { Example } from "@constants/records/ExampleRecord"
import type { WordMeaning } from "@constants/records/WordRecord"

interface ExampleRow {
  id: number
  text: string
  translations: { text: string }[]
}

interface MeaningRow {
  id: number
  note: string | null
  glosses: { text: string }[]
  examples: { example: ExampleRow }[]
}

export function createExample(row: ExampleRow): Example {
  const { id, text, translations } = row
  return {
    id,
    text,
    translation: translations[0]?.text ?? "",
  }
}

/** Describes a meaning with the first of its examples. */
export function createMeaning(row: MeaningRow): WordMeaning {
  const { id, note, glosses, examples } = row
  const [best] = examples
  return {
    id,
    glosses: glosses.map(({ text }) => text),
    note: note ?? undefined,
    example: best && createExample(best.example),
  }
}
