import { RegistryKey } from "@constants/registry"
import { repo } from "@db/repo"
import { attachDictionary, installDictionary } from "./driver"
import { version } from "./dictionaryVersion.json"

/**
 * Attaches the dictionary, after replacing it if the app ships another version. Saves
 * the version last, so an interrupted copy starts over on the next launch.
 */
export async function openDictionary(): Promise<void> {
  const installed = await repo.registry.get(RegistryKey.DICTIONARY_VERSION)
  if (installed !== version) {
    await installDictionary()
    await repo.registry.set(RegistryKey.DICTIONARY_VERSION, version)
  }
  attachDictionary()
}
