// Measures how fast swearkit and the compared packages check and censor texts of different lengths; `contributing/development/evaluation.md` describes how to read the result.
//
// Usage: bun scripts/bench.ts [en|ru|mixed]...

import { bench, do_not_optimize, group, run, summary } from "mitata"

import { type Detector, type Group, installPackages, loadDetectors } from "./compare/detectors"
import { type DictionaryName, readDictionary } from "./lib/dictionaries"
import { readSuites } from "./lib/samples"

/** Returns a function that yields the same pseudo-random numbers in `[0, 1)` for the same seed, so that every run measures the same texts. */
function createRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31
    return state / 2 ** 31
  }
}

/** Returns a text of about `length` characters of words of a list, in sentences of 5 to 15 words. */
function composeText(words: string[], length: number, random: () => number): string {
  let text = ""
  while (text.length < length) {
    const sentence = Array.from(
      { length: 5 + Math.floor(random() * 11) },
      () => words[Math.floor(random() * words.length)]!,
    )
    text += `${sentence.join(" ")}. `
  }
  return text
}

/** The texts that a group is measured on. */
interface Texts {
  /** Short messages without profanity from the hand-selected samples, checked one by one. */
  messages: string[]
  /** About 1,000 characters of ordinary words, as `String.prototype.length` counts them. */
  paragraph: string
  /** About 100,000 characters of ordinary words. */
  document: string
  /** About 1,000 characters of ordinary words with a profane word in about every sentence. */
  profaneParagraph: string
}

/**
 * Returns the texts of a group, from its hand-selected samples and the ordinary words of its dictionaries.
 *
 * The texts without profanity have no words that any of the detectors flags, because a detector that flags a word stops checking the text, which would measure its false positives rather than its speed.
 */
async function composeTexts(name: Group, detectors: Detector[]): Promise<Texts> {
  const random = createRandom(20261219)
  const suites = await readSuites(name)
  const cases = suites.filter(suite => suite.name !== "contested").flatMap(suite => suite.cases)
  const dictionaryNames: DictionaryName[] =
    name === "en" ? ["en_US"] : name === "ru" ? ["ru_RU"] : ["en_US", "ru_RU"]
  const dictionaries = await Promise.all(dictionaryNames.map(readDictionary))
  // Words of lowercase letters only, which leave out names and capitalized abbreviations, are closer to running text.
  const lowercase = dictionaries.flatMap(dictionary =>
    dictionary.ordinary.filter(word => /^\p{Ll}+$/u.test(word)),
  )
  const words = Array.from(
    { length: 20_000 },
    () => lowercase[Math.floor(random() * lowercase.length)]!,
  ).filter(word => !detectors.some(({ has }) => has(word)))
  const profaneWords = cases.flatMap(testCase => testCase.profane)
  // One word in ten is profane, about one a sentence.
  const mixedWords = [
    ...words.slice(0, 900),
    ...Array.from({ length: 100 }, (_, index) => profaneWords[index % profaneWords.length]!),
  ]
  return {
    messages: cases
      .filter(testCase => !testCase.profane.length)
      .map(testCase => testCase.text)
      .filter(text => !detectors.some(({ has }) => has(text))),
    paragraph: composeText(words, 1000, random),
    document: composeText(words, 100_000, random),
    profaneParagraph: composeText(mixedWords, 1000, random),
  }
}

/** Registers the benchmarks of a group. */
async function addGroup(name: Group): Promise<void> {
  const detectors: Detector[] = await loadDetectors(name)
  const texts = await composeTexts(name, detectors)
  const cases: [string, (detector: Detector) => unknown][] = [
    [`${texts.messages.length} short messages, hasProfanity`, ({ has }) => texts.messages.map(has)],
    ["1,000 characters, hasProfanity", ({ has }) => has(texts.paragraph)],
    ["100,000 characters, hasProfanity", ({ has }) => has(texts.document)],
    [
      "1,000 characters with profanity, censorProfanity",
      ({ censor }) => censor(texts.profaneParagraph),
    ],
  ]
  for (const [label, measure] of cases) {
    group(`${name}: ${label}`, () => {
      summary(() => {
        for (const detector of detectors) {
          bench(detector.name, () => {
            detector.clearCache?.()
            do_not_optimize(measure(detector))
          })
        }
      })
    })
  }
}

await installPackages()
const names = process.argv.slice(2) as Group[]
for (const name of names.length ? names : (["en", "ru", "mixed"] as const)) await addGroup(name)
await run({ colors: false })
