import { DEFAULT_REGISTRY, type RegistryValues } from "@constants/registry"

// Stands in for the native databases, which Jest cannot open.
export const repo = {
  kanji: {
    findByLevel: jest.fn(async () => []),
  },
  levels: {
    findBySystem: jest.fn(async () => []),
  },
  registry: {
    get: jest.fn(async (key: keyof RegistryValues) => DEFAULT_REGISTRY[key]),
    set: jest.fn(async () => {}),
  },
  words: {
    findByLevel: jest.fn(async () => []),
  },
}
