// Reads the words of the Hunspell dictionaries with the reviewed classification of `scripts/evaluation/dictionaries/`, which the comparison measures false positives on.

import { join } from "node:path"

import { readHunspellWords } from "./hunspell"

/** The dictionaries of the comparison, by their names in `scripts/evaluation/dictionaries/`, with their paths in the LibreOffice repository. */
const dictionaryPaths = { en_US: "en/en_US", ru_RU: "ru_RU/ru_RU" } as const

export type DictionaryName = keyof typeof dictionaryPaths

/** The words of a dictionary by their classification. */
export interface Dictionary {
  name: DictionaryName
  /** Words without a profane sense, which a detector must not flag. */
  ordinary: string[]
  /** Profanity within the scope of the locale. */
  profane: string[]
  /** Words with an ordinary and a profane sense, or with a classification that depends on policy, which the comparison does not score. */
  contested: string[]
}

/**
 * Parses a classification file: a line that ends with a colon, such as `profane:`, starts a section of words, one per line.
 *
 * Throws on a word outside a known section, so that a typo in a section name fails loudly.
 */
function parseClassification(text: string): Record<"profane" | "contested", Set<string>> {
  const sections = { profane: new Set<string>(), contested: new Set<string>() }
  let section: Set<string> | undefined
  for (const line of text.split("\n")) {
    const word = line.trim()
    if (!word || word.startsWith("#")) continue
    if (word.endsWith(":")) {
      section = sections[word.slice(0, -1) as keyof typeof sections]
      if (!section) throw new Error(`Unknown section ${word}`)
    } else {
      if (!section) throw new Error(`The word ${word} is outside a section`)
      section.add(word)
    }
  }
  return sections
}

/** Returns the classified words of a dictionary, downloading it to the cache on the first run. */
export async function readDictionary(name: DictionaryName): Promise<Dictionary> {
  const [words, classification] = await Promise.all([
    readHunspellWords(dictionaryPaths[name]),
    Bun.file(join(import.meta.dir, `../evaluation/dictionaries/${name}.txt`)).text(),
  ])
  const { profane, contested } = parseClassification(classification)
  const dictionary: Dictionary = { name, ordinary: [], profane: [], contested: [] }
  for (const word of [...words].sort()) {
    dictionary[profane.has(word) ? "profane" : contested.has(word) ? "contested" : "ordinary"].push(
      word,
    )
  }
  return dictionary
}
