import {
  LEVEL_NAMES,
  LEVELS_BY_SYSTEM,
  LevelSystem,
  type Level,
} from "@constants/levels"
import type { DatasetKanji } from "./dataset"

type KanjiLevels = Map<string, Pick<DatasetKanji, "level">>

/** Finds a level by its name in the dataset, such as N5. */
export function findJLPTLevel(name?: string): Level | undefined {
  return LEVELS_BY_SYSTEM[LevelSystem.JLPT].find(
    (level) => LEVEL_NAMES[level].name === name,
  )
}

/** Reads the lowest bit of the flag, where bit 0 stands for year 1. */
function findSchoolLevel(grade: number): Level {
  // eslint-disable-next-line no-bitwise
  const lowestBit = grade & -grade
  return LEVELS_BY_SYSTEM[LevelSystem.SCHOOL][Math.log2(lowestBit)]
}

export function findKanjiLevels({ level = {} }: DatasetKanji): Level[] {
  const { jlpt, grade } = level
  const year = grade ? findSchoolLevel(grade) : undefined
  return [findJLPTLevel(jlpt), year].flatMap((found) => found ?? [])
}

/** Finds the year of the hardest kanji of a word, if schools teach all of them. */
export function findWordYear(
  kanji: KanjiLevels,
  text: string,
): Level | undefined {
  const grades = [...text]
    .filter((character) => kanji.has(character))
    .map((character) => kanji.get(character)?.level?.grade ?? 0)
  const isTaught = grades.length > 0 && grades.every((grade) => grade > 0)
  return isTaught ? findSchoolLevel(Math.max(...grades)) : undefined
}
