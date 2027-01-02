import { DEFAULT_REGISTRY, type RegistryValues } from "@constants/registry"

// Stands in for the native databases, which Jest cannot open.
export const repo = {
  examples: {
    findByMeaning: jest.fn(async () => undefined),
  },
  grammar: {
    findByLevel: jest.fn(async () => []),
    findById: jest.fn(async () => undefined),
    findPlace: jest.fn(async () => undefined),
  },
  kanji: {
    findById: jest.fn(async () => undefined),
    findPlace: jest.fn(async () => undefined),
    findWordGroups: jest.fn(async () => []),
    findStrokes: jest.fn(async () => []),
    findParts: jest.fn(async () => []),
    findByPart: jest.fn(async () => []),
    findSoundFamily: jest.fn(async () => undefined),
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
    findMadeWith: jest.fn(async () => []),
    findWithSound: jest.fn(async () => new Map()),
    findByLevel: jest.fn(async () => []),
  },
}

export const openLearnerData = jest.fn(async () => {})

export const prepareDictionary = jest.fn(async () => {})

export const repairDictionary = jest.fn(async () => {})

export const onDictionaryDamage = jest.fn(() => () => {})
