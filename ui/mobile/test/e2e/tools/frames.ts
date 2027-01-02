import "detox"

/** Tells where the phone draws something, in pixels. */
export interface Frame {
  x: number
  y: number
  width: number
  height: number
}

// Allows for rounding to whole pixels.
const TOLERANCE = 2

/** Measures all elements that match, in any order. */
export async function measureAll(
  matcher: Detox.NativeMatcher,
): Promise<Frame[]> {
  const found = await element(matcher).getAttributes()
  const all = "elements" in found ? found.elements : [found]
  return all.map(({ frame }) => frame as Frame)
}

/** Returns how far apart the centers are, from left to right. */
export function getCenterDistance(first: Frame, second: Frame): number {
  return Math.abs(first.x + first.width / 2 - (second.x + second.width / 2))
}

export function isAbove(upper: Frame, lower: Frame): boolean {
  return upper.y + upper.height <= lower.y + TOLERANCE
}

function isLeftOf(left: Frame, right: Frame): boolean {
  return left.x + left.width <= right.x + TOLERANCE
}

export function isInside(inner: Frame, outer: Frame): boolean {
  return (
    inner.x >= outer.x - TOLERANCE &&
    inner.x + inner.width <= outer.x + outer.width + TOLERANCE &&
    inner.y >= outer.y - TOLERANCE &&
    inner.y + inner.height <= outer.y + outer.height + TOLERANCE
  )
}

/** Counts the pairs of elements that cover each other. */
export function countOverlaps(frames: Frame[]): number {
  const isApart = (first: Frame, second: Frame) =>
    isLeftOf(first, second) ||
    isLeftOf(second, first) ||
    isAbove(first, second) ||
    isAbove(second, first)
  return frames
    .flatMap((first, index) =>
      frames.slice(index + 1).map((second) => isApart(first, second)),
    )
    .filter((areApart) => !areApart).length
}
