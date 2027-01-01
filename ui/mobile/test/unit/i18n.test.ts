import { hasMessage } from "@i18n"
import { messages } from "@i18n/message"

function messageKeys(value: object): string[] {
  return Object.values(value).flatMap((entry) =>
    typeof entry === "string" ? [entry] : messageKeys(entry),
  )
}

describe("messages", () => {
  it("has an FTL message for every mobile key", () => {
    const missing = messageKeys(messages).filter((key) => !hasMessage(key))

    expect(missing).toEqual([])
  })
})
