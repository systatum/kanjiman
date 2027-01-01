import { count, eq } from "drizzle-orm"
import {
  LEVEL_NAMES,
  LEVELS_BY_SYSTEM,
  type Level,
  type LevelSystem,
} from "@constants/levels"
import type { LevelRecord } from "@constants/records/LevelRecord"
import { db } from "@db/driver"
import { kanji, kanjiLevels } from "@db/schema/dictionary"

const SAMPLE_SIZE = 5

class LevelsRepo {
  findBySystem(system: LevelSystem): Promise<LevelRecord[]> {
    return Promise.all(
      LEVELS_BY_SYSTEM[system].map(async (level) => ({
        level,
        ...LEVEL_NAMES[level],
        kanjiCount: await this.countKanji(level),
        sampleKanji: await this.findSampleKanji(level),
      })),
    )
  }

  private async countKanji(level: Level): Promise<number> {
    const [row] = await db
      .select({ kanjiCount: count() })
      .from(kanjiLevels)
      .where(eq(kanjiLevels.level, level))
    return row.kanjiCount
  }

  private async findSampleKanji(level: Level): Promise<string> {
    const sample = await db
      .select({ literal: kanji.literal })
      .from(kanjiLevels)
      .innerJoin(kanji, eq(kanji.id, kanjiLevels.kanjiId))
      .where(eq(kanjiLevels.level, level))
      .orderBy(kanji.position)
      .limit(SAMPLE_SIZE)
    return sample.map(({ literal }) => literal).join("")
  }
}

export default new LevelsRepo()
