/** Reads the texts of one owner as a JSON list in their stored order. */
function orderedList(table: string, condition: string): string {
  return `(
    SELECT json_group_array(text) FROM (
      SELECT text FROM ${table} WHERE ${condition} ORDER BY position
    )
  )`
}

// Expect the reading as r and the meaning as m in the query around them.
export const KANA_LIST = orderedList("reading_kana", "reading_id = r.id")
export const SPELLING_LIST = orderedList(
  "reading_spelling",
  "reading_id = r.id",
)
export const GLOSS_LIST = orderedList(
  "meaning_gloss",
  "meaning_id = m.id AND language = 'en'",
)
