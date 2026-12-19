// Expands the word lists of the LibreOffice Hunspell dictionaries, which the false-positive check runs the locales on.

import { readCachedText } from "./cache"

// A commit rather than a branch, so that the result of a run does not change with the dictionaries.
const dictionariesCommit = "79195b017e6d70151337856c59e7d13d311d6630"

/** The SHA-256 checksums of the files of the dictionaries at `dictionariesCommit`. */
const checksums: Readonly<Record<string, string>> = {
  "en/en_US.aff": "e746c882dd6f303c2c46e7452804b9201115a6942cfeb15f18f8edf774d2e24e",
  "en/en_US.dic": "f0b1a234bd178bdd01875b2a392a9647f888b8fe879f79c52aae62c2759b3647",
  "ru_RU/ru_RU.aff": "38ce7d4af78e211e9bafe4bf7e3d6a2c420591136cb738ec6648f8fdf6524cd7",
  "ru_RU/ru_RU.dic": "f6047416a0204adbecf3a451b874ec8a97ee37e2cbc714466ef04d8dbcc0d6fc",
}

/** An affix rule of a Hunspell `.aff` file. */
interface Affix {
  strip: string
  add: string
  condition: RegExp
}

/** Parses the prefix and suffix rules of a `.aff` file by their flags. */
function parseAffixes(aff: string) {
  const prefixes = new Map<string, Affix[]>()
  const suffixes = new Map<string, Affix[]>()
  for (const line of aff.split("\n")) {
    const [kind, flag, strip, add, condition] = line.trim().split(/\s+/u)
    if ((kind !== "PFX" && kind !== "SFX") || !flag || !strip || !add || !condition) continue
    const rules = kind === "PFX" ? prefixes : suffixes
    const affix = {
      strip: strip === "0" ? "" : strip,
      add: add === "0" ? "" : add.split("/")[0]!,
      condition: new RegExp(kind === "PFX" ? `^${condition}` : `${condition}$`, "u"),
    }
    rules.set(flag, [...(rules.get(flag) ?? []), affix])
  }
  return { prefixes, suffixes }
}

/**
 * Returns the word forms of a Hunspell dictionary of the LibreOffice repository, such as `en/en_US`, downloading it to the cache on the first run.
 *
 * Expands the stems with their single-letter affix flags without combining a prefix with a suffix, so the list is not complete.
 */
export async function readHunspellWords(dictionary: string): Promise<Set<string>> {
  const [dic, aff] = await Promise.all(
    [".dic", ".aff"].map(extension => {
      const file = `${dictionary}${extension}`
      const sha256 = checksums[file]
      if (!sha256) throw new Error(`No checksum of the Hunspell file ${file}`)
      return readCachedText(
        `hunspell/${dictionariesCommit}/${file}`,
        `https://raw.githubusercontent.com/LibreOffice/dictionaries/${dictionariesCommit}/${file}`,
        sha256,
      )
    }),
  )
  const { prefixes, suffixes } = parseAffixes(aff!)
  const words = new Set<string>()
  // The first line holds the number of stems.
  for (const line of dic!.split("\n").slice(1)) {
    const [stem = "", flags = ""] = line.trim().split("/")
    if (!stem) continue
    words.add(stem)
    for (const flag of flags) {
      for (const { strip, add, condition } of suffixes.get(flag) ?? []) {
        if (condition.test(stem) && stem.endsWith(strip))
          words.add(stem.slice(0, stem.length - strip.length) + add)
      }
      for (const { strip, add, condition } of prefixes.get(flag) ?? []) {
        if (condition.test(stem) && stem.startsWith(strip))
          words.add(add + stem.slice(strip.length))
      }
    }
  }
  return words
}
