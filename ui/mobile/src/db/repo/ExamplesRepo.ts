import { asc, eq } from "drizzle-orm"
import { LANGUAGE } from "@constants/language"
import type { MeaningExamples } from "@constants/records/ExampleRecord"
import { db } from "@db/driver"
import { meanings } from "@db/schema/dictionary"
import { findMarkableForms, findPatternKana } from "./GrammarRepo"
import { createExample } from "./meaning"

class ExamplesRepo {
  async findByMeaning(meaningId: number): Promise<MeaningExamples | undefined> {
    const found = await db.query.meanings.findFirst({
      where: eq(meanings.id, meaningId),
      with: {
        glosses: {
          where: (gloss) => eq(gloss.language, LANGUAGE),
          orderBy: (gloss) => asc(gloss.position),
        },
        grammar: {
          with: { forms: { orderBy: (form) => asc(form.position) } },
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
    const { reading, grammar, glosses, examples } = found
    const details = {
      glosses: glosses.map(({ text }) => text),
      examples: examples.map(({ example }) => createExample(example)),
    }
    if (grammar) {
      const { pattern, forms } = grammar
      const kana = findPatternKana(pattern, forms)
      return {
        word: pattern,
        isGrammar: true,
        kana: kana ? [kana] : [],
        spellings: findMarkableForms(forms),
        ...details,
      }
    }
    return {
      word: reading?.word.text ?? "",
      isGrammar: false,
      kana: reading?.kana.map(({ text }) => text) ?? [],
      spellings: reading?.spellings.map(({ text }) => text) ?? [],
      ...details,
    }
  }
}

export default new ExamplesRepo()
