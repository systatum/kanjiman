import { sql } from "drizzle-orm"
import { kanji, words } from "@db/schema/dictionary"

/**
 * Tells whether a word is written with the kanji. The dataset also links words that
 * only have it in a rare spelling, such as 囁く to 私, for 私語く.
 */
export const isWrittenWithKanji = sql<boolean>`instr(${words.text}, ${kanji.literal}) > 0`
