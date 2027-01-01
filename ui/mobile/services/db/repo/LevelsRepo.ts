import { opsqlite } from "@db/driver"
import {
  LEVEL_NAMES,
  LEVELS_BY_SYSTEM,
  type Level,
  type LevelSystem,
} from "@constants/levels"

/** Represents one level, with the numbers and samples that the list of levels shows. */
export interface LevelRecord {
  level: Level
  /** Names the level inside its system, such as N5. */
  name: string
  /** Names the level on its own, such as JLPT N5. */
  title: string
  kanjiCount: number
  /** Holds the most common kanji of the level, such as 人一大日出. */
  sampleKanji: string
}

const SAMPLE_SIZE = 5

class LevelsRepo {
  findBySystem(system: LevelSystem): Promise<LevelRecord[]> {
    return Promise.all(
      LEVELS_BY_SYSTEM[system].map(async (level) => ({
        level,
        ...LEVEL_NAMES[level],
        ...(await this.findKanji(level)),
      })),
    )
  }

  /** Counts the kanji of a level and joins the most common ones. */
  private async findKanji(
    level: Level,
  ): Promise<Pick<LevelRecord, "kanjiCount" | "sampleKanji">> {
    const result = await opsqlite.execute(
      `SELECT
        (SELECT COUNT(*) FROM kanji_level WHERE level = ?1) AS kanjiCount,
        (SELECT group_concat(literal, '') FROM (
          SELECT k.literal FROM kanji_level kl
          JOIN kanji k ON k.id = kl.kanji_id
          WHERE kl.level = ?1
          ORDER BY k.position LIMIT ${SAMPLE_SIZE}
        )) AS sampleKanji`,
      [level],
    )
    const [row] = result.rows
    return {
      kanjiCount: Number(row.kanjiCount),
      sampleKanji: String(row.sampleKanji ?? ""),
    }
  }
}

export default new LevelsRepo()
