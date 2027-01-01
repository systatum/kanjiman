export interface SentenceParts {
  before: string
  /** Holds the studied word as the sentence writes it, or nothing if it is not there. */
  word: string
  after: string
}

const KANA_ENDING = /[ぁ-ん]$/
const ONLY_KANA = /^[ぁ-んァ-ヶー]+$/
const MIN_KANA_LENGTH = 2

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
