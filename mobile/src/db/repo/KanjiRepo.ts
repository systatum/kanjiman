import { opsqlite } from "@db/driver"
import type { Level } from "@constants/levels"
import type { KanjiSummary } from "@constants/records/KanjiRecord"

class KanjiRepo {
  async findByLevel(level: Level): Promise<KanjiSummary[]> {
    const result = await opsqlite.execute(
      `SELECT k.id, k.literal
      FROM kanji_level kl
      JOIN kanji k ON k.id = kl.kanji_id
      WHERE kl.level = ?
      ORDER BY k.position`,
      [level],
    )
    return result.rows as unknown as KanjiSummary[]
  }
}

export default new KanjiRepo()
