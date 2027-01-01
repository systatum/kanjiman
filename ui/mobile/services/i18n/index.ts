import {
  FluentBundle,
  FluentResource,
  type FluentVariable,
} from "@fluent/bundle"
import mainFtl from "../../locales/en-US/main.ftl"

export const DEFAULT_LOCALE = "en-US"

// Re-enable isolation when adding a locale that reads from right to left.
const bundle = new FluentBundle(DEFAULT_LOCALE, { useIsolating: false })

const errors = bundle.addResource(new FluentResource(mainFtl))
if (errors.length > 0) {
  throw new Error(`Invalid FTL: ${errors.join(", ")}`)
}

type MessageValues = Record<string, FluentVariable>

export function formatMessage(
  { id }: { id: string },
  values?: MessageValues,
): string {
  const message = bundle.getMessage(id)
  if (!message?.value) {
    return id
  }
  return bundle.formatPattern(message.value, values)
}

export function useIntl(): { formatMessage: typeof formatMessage } {
  return { formatMessage }
}

export function hasMessage(id: string): boolean {
  return bundle.hasMessage(id)
}
