import { DEFAULT_REGISTRY, type RegistryValues } from "@constants/registry"

// Stands in for the native databases, which Jest cannot open.
export const repo = {
  examples: {
    findByMeaning: jest.fn(async () => undefined),
  },
  kanji: {
    findById: jest.fn(async () => undefined),
    findPlace: jest.fn(async () => undefined),
    findWordGroups: jest.fn(async () => []),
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
    findById: jest.fn(async () => undefined),
    findPlace: jest.fn(async () => undefined),
    findReadings: jest.fn(async () => []),
    findByLevel: jest.fn(async () => []),
  },
}

export const prepareDictionary = jest.fn(async () => {})

export const runMigrations = jest.fn(async () => {})
