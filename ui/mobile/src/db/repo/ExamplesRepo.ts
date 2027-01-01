import { asc, eq } from "drizzle-orm"
import { LANGUAGE } from "@constants/language"
import type { MeaningExamples } from "@constants/records/ExampleRecord"
import { db } from "@db/driver"
import { meanings } from "@db/schema/dictionary"

class ExamplesRepo {
  async findByMeaning(meaningId: number): Promise<MeaningExamples | undefined> {
    const found = await db.query.meanings.findFirst({
      where: eq(meanings.id, meaningId),
      with: {
        glosses: {
          where: (gloss) => eq(gloss.language, LANGUAGE),
          orderBy: (gloss) => asc(gloss.position),
        },
        reading: {
          with: {
            word: true,
            kana: { orderBy: (kana) => asc(kana.position) },
            spellings: { orderBy: (spelling) => asc(spelling.position) },
          },
        },
        examples: {
          orderBy: (entry) => asc(entry.position),
          with: {
            example: {
              with: {
                translations: {
                  where: (entry) => eq(entry.language, LANGUAGE),
                },
              },
            },
          },
        },
      },
    })
    if (!found) {
      return undefined
    }
    const { reading, glosses, examples } = found
    return {
      word: reading.word.text,
      kana: reading.kana.map(({ text }) => text),
      spellings: reading.spellings.map(({ text }) => text),
      glosses: glosses.map(({ text }) => text),
      examples: examples.map(({ example }) => ({
        id: example.id,
        text: example.text,
        translation: example.translations[0]?.text ?? "",
      })),
    }
  }
}

export default new ExamplesRepo()
