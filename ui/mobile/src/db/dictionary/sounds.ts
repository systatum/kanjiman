import type { DatasetKanji, DatasetReading } from "./dataset"

const KATAKANA = /[ァ-ヶ]/g
const KATAKANA_TO_HIRAGANA = -0x60
const VOICING_MARKS = /[\u3099\u309A]/g

/** Removes the voicing marks, so that が and か compare as equal. */
function unvoice(text: string): string {
  return text.normalize("NFD").replace(VOICING_MARKS, "").normalize("NFC")
}

export function toHiragana(text: string): string {
  return text.replace(KATAKANA, (character) =>
    String.fromCharCode(character.charCodeAt(0) + KATAKANA_TO_HIRAGANA),
  )
}

/** Tells whether a sound only changed its end, such as がっ in 学校 for がく. */
function isEndChanged(sound: string, known: string): boolean {
  return (
    sound.endsWith("っ") &&
    sound.length > 1 &&
    known.length === sound.length &&
    known.slice(0, -1) === sound.slice(0, -1)
  )
}

/** Lists the ways to read a kanji, in a form that findShownKanji can compare. */
export function findSounds({ on = [], kun = [] }: DatasetKanji): string[] {
  return [...on, ...kun].map((reading) => {
    const [stem] = reading.replaceAll("-", "").split(".")
    return unvoice(toHiragana(stem))
  })
}

/** Lists the kanji that a word reads in one of their own ways, unlike 海苔 (のり). */
export function findShownKanji(
  { furigana = [] }: DatasetReading,
  kanji: Map<string, { sounds: string[] }>,
): string[] {
  return furigana
    .filter(({ t, r }) => {
      const sounds = r ? kanji.get(t)?.sounds : undefined
      if (!r || !sounds) {
        return false
      }
      const sound = unvoice(r)
      return sounds.some(
        (known) => known === sound || isEndChanged(sound, known),
      )
    })
    .map(({ t }) => t)
}
