// Breaks a word into two lines instead of making it smaller than this.
const MIN_SIZE_OF_ONE_LINE = 14

interface Space {
  width: number
  height: number
  /** Holds the size of a word that is short enough. */
  fontSize: number
  lineHeight: number
}

/**
 * Finds the largest font size at which the whole word fits. Counts every character as a
 * full square, which Japanese ones are.
 */
export function fitFontSize(text: string, space: Space): number {
  const { width, height, fontSize, lineHeight } = space
  const { length } = [...text]
  const fitLines = (lineCount: number, charactersPerLine: number) =>
    Math.min(
      fontSize,
      Math.floor(width / charactersPerLine),
      Math.floor(height / lineCount / lineHeight),
    )
  const sizeOfOneLine = fitLines(1, length)
  // Leaves room for one more character, since some cannot start a line, such as ー.
  const sizeOfTwoLines = fitLines(2, Math.ceil(length / 2) + 1)
  return sizeOfOneLine >= MIN_SIZE_OF_ONE_LINE
    ? sizeOfOneLine
    : Math.max(sizeOfOneLine, sizeOfTwoLines)
}
