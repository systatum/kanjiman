import { and, asc, eq, lt } from "drizzle-orm"
import { LANGUAGE } from "@constants/language"
import type { Level } from "@constants/levels"
import type {
  GrammarDetails,
  GrammarSummary,
} from "@constants/records/GrammarRecord"
import { db } from "@db/driver"
import { grammar, meaningGlosses, meanings } from "@db/schema/dictionary"
import { createMeaning } from "./meaning"
import { findPlaceInList, type ListPlace } from "./places"

const GLOSSES_IN_SUMMARY = 2
const KANJI = /[\u3400-\u9fff]/

/**
 * Leaves out a single kana, such as は. Most sentences also have it inside other words,
 * so an example could mark the wrong one.
 */
export function findMarkableForms(forms: { text: string }[]): string[] {
  return forms.map(({ text }) => text).filter((text) => text.length > 1)
}

/** Finds the reading of a pattern. One without kanji needs none. */
export function findPatternKana(
  pattern: string,
  forms: { text: string }[],
): string | undefined {
  if (!KANJI.test(pattern)) {
    return undefined
  }
  return forms.find(({ text }) => !KANJI.test(text))?.text
}

class GrammarRepo {
  async findByLevel(level: Level): Promise<GrammarSummary[]> {
    const rows = await db
      .select({
        id: grammar.id,
        pattern: grammar.pattern,
        gloss: meaningGlosses.text,
        note: meanings.note,
      })
      .from(grammar)
      .innerJoin(
        meanings,
        and(eq(meanings.grammarId, grammar.id), eq(meanings.position, 0)),
      )
      .innerJoin(
        meaningGlosses,
        and(
          eq(meaningGlosses.meaningId, meanings.id),
          eq(meaningGlosses.language, LANGUAGE),
          lt(meaningGlosses.position, GLOSSES_IN_SUMMARY),
        ),
      )
      .where(eq(grammar.level, level))
      .orderBy(grammar.position, meaningGlosses.position)

    const summaries = new Map<number, GrammarSummary>()
    for (const { note, ...row } of rows) {
      const summary = summaries.get(row.id)
      if (summary) {
        summary.gloss += `, ${row.gloss}`
      } else {
        summaries.set(row.id, { ...row, note: note ?? undefined })
      }
    }
    return [...summaries.values()]
  }

  async findPlace(
    grammarId: number,
    level: Level,
  ): Promise<ListPlace | undefined> {
    const found = await db
      .select({ id: grammar.id })
      .from(grammar)
      .where(eq(grammar.level, level))
      .orderBy(grammar.position)
    return findPlaceInList(found, grammarId)
  }

  async findById(grammarId: number): Promise<GrammarDetails | undefined> {
    const found = await db.query.grammar.findFirst({
      where: eq(grammar.id, grammarId),
      with: {
        forms: { orderBy: (form) => asc(form.position) },
        meanings: {
          orderBy: (entry) => asc(entry.position),
          with: {
            glosses: {
              where: (gloss) => eq(gloss.language, LANGUAGE),
              orderBy: (gloss) => asc(gloss.position),
            },
            examples: {
              orderBy: (entry) => asc(entry.position),
              limit: 1,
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
        },
      },
    })
    return (
      found && {
        id: found.id,
        pattern: found.pattern,
        kana: findPatternKana(found.pattern, found.forms),
        forms: findMarkableForms(found.forms),
        meanings: found.meanings.map(createMeaning),
      }
    )
  }
}

export default new GrammarRepo()
