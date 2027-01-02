import { open } from "@op-engineering/op-sqlite"

// Has its own connection, since the other one may be saving rows at the same time.
const decoder = open({ name: "decoder", location: ":memory:" })

/**
 * Turns bytes into text. Lets SQLite do it, since the phone has no decoder of its own and
 * one written in JavaScript takes many times longer.
 */
export function decodeUTF8(bytes: Uint8Array): string {
  const { rawRows } = decoder.executeRawSync("SELECT CAST(? AS TEXT)", [
    bytes.buffer as ArrayBuffer,
  ])
  return rawRows[0][0] as string
}
