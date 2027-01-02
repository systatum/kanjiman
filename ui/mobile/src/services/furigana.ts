import type { SentencePiece } from "@constants/records/ExampleRecord"

/** Represents text that looks the same throughout, with its reading if it has one. */
export interface SentencePart {
  text: string
  kana?: string
  /** Tells whether the part belongs to the word that the sentence shows. */
  isStudied: boolean
}

interface SentenceParts {
  before: string
  /** Holds the studied word as the sentence writes it, or nothing if it is not there. */
  word: string
  after: string
}

const KANA_ENDING = /[ぁ-ん]$/
const ONLY_KANA = /^[ぁ-んァ-ヶー]+$/
const MIN_KANA_LENGTH = 2
// Keeps a Latin word or a number together, and splits everything else.
const CHARACTERS = /[!-~\u00c0-\u024f]+ ?|[^]/gu
// Follow the usual rules for the start and the end of a Japanese line.
const NEVER_FIRST =
  /^[、。，．・：；？！ー〜～…‥）］｝〕〉》」』】”’ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ々ゝゞヽヾ!?,.:;)\]} ]/u
const NEVER_LAST = /[（［｛〔〈《「『【“‘([{]$/u
const SPACES = / /g
const WIDE_SPACE = "\u00a0"

/** Lists a form and its shorter stems: 生まれる, 生まれ, 生ま, 生. */
function listStems(form: string): string[] {
  const stems = [form]
  let stem = form
  while (KANA_ENDING.test(stem) && stem.length > 1) {
    stem = stem.slice(0, -1)
    stems.push(stem)
  }
  // Drops short kana stems, since one kana appears in almost every sentence.
  return stems.filter(
    (text) =>
      text === form || !ONLY_KANA.test(text) || text.length >= MIN_KANA_LENGTH,
  )
}

/** Finds the studied word in a sentence, trying its forms in the given order. */
export function splitSentence(
  sentence: string,
  forms: string[],
): SentenceParts {
  const word = forms.flatMap(listStems).find((stem) => sentence.includes(stem))
  if (word === undefined) {
    return {
      before: sentence,
      word: "",
      after: "",
    }
  }
  const start = sentence.indexOf(word)
  return {
    before: sentence.slice(0, start),
    word,
    after: sentence.slice(start + word.length),
  }
}

/** Splits a sentence into parts, where each reading and each character is one. */
function listParts(pieces: SentencePiece[], forms: string[]): SentencePart[] {
  const sentence = pieces.map(([text]) => text).join("")
  const { before, word } = splitSentence(sentence, forms)
  const wordStart = before.length
  const wordEnd = wordStart + word.length

  const parts: SentencePart[] = []
  let position = 0
  for (const [pieceText, kana] of pieces) {
    const texts = kana ? [pieceText] : pieceText.match(CHARACTERS) ?? []
    for (const text of texts) {
      const end = position + text.length
      const isStudied = position < wordEnd && end > wordStart
      parts.push({ text, kana, isStudied })
      position = end
    }
  }
  return parts
}

/** Adds a part to its line, as one text with the last part if they look alike. */
function joinPart(unit: SentencePart[], part: SentencePart): void {
  const last = unit[unit.length - 1]
  const isAlike =
    last && !last.kana && !part.kana && last.isStudied === part.isStudied
  if (isAlike) {
    last.text += part.text
  } else {
    unit.push({ ...part })
  }
}

/**
 * Splits a sentence into units that stay on one line. A line can end after each of them,
 * so that no line starts with 。 or ends with 「.
 */
export function splitIntoUnits(
  pieces: SentencePiece[],
  forms: string[],
): SentencePart[][] {
  const units: SentencePart[][] = []
  let previous = ""
  for (const part of listParts(pieces, forms)) {
    const isAttached =
      units.length > 0 &&
      (NEVER_FIRST.test(part.text) || NEVER_LAST.test(previous))
    if (!isAttached) {
      units.push([])
    }
    // Keeps the width of a space, which is lost at the end of a text otherwise.
    const text = part.text.replace(SPACES, WIDE_SPACE)
    joinPart(units[units.length - 1], { ...part, text })
    previous = part.text
  }
  return units
}
