import { formatMessage, hasMessage } from "@i18n"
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

  it("writes a single reading without the plural", () => {
    const countReadings = (count: number) =>
      formatMessage({ id: messages.word.readingCount }, { count })

    expect(countReadings(1)).toBe("1 reading")
    expect(countReadings(2)).toBe("2 readings")
    expect(countReadings(5)).toBe("5 readings")
  })
})
