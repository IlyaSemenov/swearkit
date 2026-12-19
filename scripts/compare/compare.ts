// Prints how swearkit and other packages handle the evaluation data, as Markdown tables for README.md; `contributing/development/evaluation.md` describes the data and how to update the comparison.
//
// Usage: bun scripts/compare/compare.ts [en|ru|mixed]...

import { measureBundle } from "../lib/bundle"
import { readJigsawComments } from "../lib/comments"
import { type DictionaryName, readDictionary } from "../lib/dictionaries"
import { formatTable } from "../lib/markdown"
import { readCensusSurnames, readNamekitNames } from "../lib/names"
import {
  type Case,
  collectCleanWords,
  collectProfaneWords,
  readSuites,
  scoreCases,
  unscoredSuites,
} from "../lib/samples"
import {
  englishTransformations,
  russianTransformations,
  type Transformation,
} from "../lib/transformations"

import { readCoverageLists } from "./coverage"
import {
  cacheDir,
  type Detector,
  getVersion,
  type Group,
  installPackages,
  loadDetectors,
} from "./detectors"

/** Returns the name of a detector with the version of its package, such as `obscenity 0.4.6`. */
function formatName({ name }: Detector): string {
  return name === "swearkit" ? name : `${name} ${getVersion(name)}`
}

/** Formats a share of a total, such as `12/30`. */
const formatCount = (count: number, total: number) => `${count}/${total}`

/** Returns a table row of the share of texts that each detector flags, such as `FP` of ordinary words. */
function countFlagged(label: string, texts: string[], detectors: Detector[]): string[] {
  return [label, ...detectors.map(({ has }) => formatCount(texts.filter(has).length, texts.length))]
}

/** Prints the words of a list that swearkit flags, or, with `missed`, those that it does not flag, which the tables leave out. */
function printSwearkitWords(
  label: string,
  words: string[],
  swearkit: Detector,
  missed = false,
): void {
  const listed = words.filter(word => swearkit.has(word) !== missed)
  console.log(`\nswearkit ${missed ? "misses" : "flags"} ${label}: ${listed.join(" ") || "none"}`)
}

/** A text that the README shows censored by each detector, with its profane words as written. */
interface Example extends Case {
  /** The text of the first column, when the text needs an explanation, such as of its lookalike letters. */
  label?: string
}

/** The examples of the groups that the README shows. */
const examples: Partial<Record<Group, Example[]>> = {
  en: [
    { text: "Fuuuck this", profane: ["Fuuuck"] },
    { text: "That was unfuckingbelievable", profane: ["unfuckingbelievable"] },
    { text: "Sh1t happens", profane: ["Sh1t"] },
    { text: "What a dumbass", profane: ["dumbass"] },
    { text: "f u c k off", profane: ["f u c k"] },
    {
      text: "Wh\u0430t the f\u0443ck",
      profane: ["f\u0443ck"],
      label: "Wh\u0430t the f\u0443ck, with Cyrillic `\u0430` and `\u0443`",
    },
    { text: "Philip K. Dick wrote it", profane: [] },
    { text: "Summa cum laude", profane: [] },
    { text: "Shiitake risotto", profane: [] },
    { text: "Samsung Galaxy A55", profane: [] },
    { text: "A rooster is a cock", profane: [] },
  ],
  mixed: [
    { text: "Я заебался. Fuck this shit!", profane: ["заебался", "Fuck", "shit"] },
    { text: "Себастьян, подстрахуй меня", profane: [] },
    { text: "Сделала педикюр in Scunthorpe", profane: [] },
    { text: "Сука, what a mess", profane: ["Сука"] },
    { text: "Это hax?", profane: [] },
  ],
}

/** Returns the words of a text, of letters, marks, and digits. */
const splitWords = (text: string): string[] => text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []

/** Checks whether a censored text has none of the profane words of an example and every other word of it. */
function isCensoredCorrectly({ text, profane }: Example, censored: string): boolean {
  const ordinary = splitWords(profane.reduce((rest, word) => rest.replace(word, " "), text))
  const kept = splitWords(censored)
  return (
    profane.every(word => !censored.includes(word)) && ordinary.every(word => kept.includes(word))
  )
}

/** Prints how each detector censors the examples of a group, as the README shows them. */
function compareExamples(group: Group, detectors: Detector[], header: string[]): void {
  const groupExamples = examples[group]
  if (!groupExamples) return
  console.log(
    "\nExamples: ✅ the profanity is censored and the ordinary words are kept; ❌ the profanity is missed or an ordinary word is censored:\n",
  )
  const escape = (text: string) => text.replaceAll(/[*|]/gu, character => `\\${character}`)
  const rows = groupExamples.map(example => [
    example.label ?? example.text,
    ...detectors.map(({ censor }) => {
      const censored = censor(example.text)
      return `${isCensoredCorrectly(example, censored) ? "✅" : "❌"} ${escape(censored)}`
    }),
  ])
  console.log(`${formatTable(["Text", ...header.slice(1)], rows, true)}\n`)
}

/** Prints the comparison of the detectors on the hand-selected samples of `scripts/evaluation/` and on synthetic transformations of their words. */
async function compareSamples(
  group: Group,
  detectors: Detector[],
  header: string[],
): Promise<void> {
  const suites = await readSuites(group)
  console.log(
    "Hand-selected samples, as false negatives among texts with profanity and false positives among texts without it:\n",
  )
  console.log(
    formatTable(
      header,
      suites
        .filter(suite => !unscoredSuites.has(suite.name))
        .flatMap(suite => {
          const scores = detectors.map(({ has }) => scoreCases(suite.cases, has))
          const rows: string[][] = []
          if (scores[0]!.profane)
            rows.push([
              `${suite.name}: FN`,
              ...scores.map(score => formatCount(score.missed.length, score.profane)),
            ])
          if (scores[0]!.clean)
            rows.push([
              `${suite.name}: FP`,
              ...scores.map(score => formatCount(score.flagged.length, score.clean)),
            ])
          return rows
        }),
    ),
  )

  for (const suite of suites.filter(suite => unscoredSuites.has(suite.name))) {
    console.log(`\nTexts of \`${suite.name}\` that each detector flags, unscored:\n`)
    console.log(
      formatTable(header, [
        countFlagged(
          "flagged",
          suite.cases.map(({ text }) => text),
          detectors,
        ),
      ]),
    )
  }

  if (group === "mixed") return
  const transformations: Transformation[] =
    group === "en" ? englishTransformations : russianTransformations
  const profaneWords = collectProfaneWords(suites)
  const cleanWords = collectCleanWords(suites)
  console.log(
    `\nSynthetic transformations of the ${profaneWords.length} profane and ${cleanWords.length} ordinary words of the samples: of the profane words that a detector finds as written, how many it still finds, and of the ordinary words that it does not flag as written, how many it flags:\n`,
  )
  const rows: string[][] = []
  for (const transformation of transformations) {
    const found: string[] = []
    const flagged: string[] = []
    for (const { has } of detectors) {
      const profane = profaneWords
        .filter(has)
        .map(transformation.apply)
        .filter(word => word !== undefined)
      const clean = cleanWords
        .filter(word => !has(word))
        .map(transformation.apply)
        .filter(word => word !== undefined)
      found.push(formatCount(profane.filter(has).length, profane.length))
      flagged.push(formatCount(clean.filter(has).length, clean.length))
    }
    rows.push(
      [`${transformation.name}: found`, ...found],
      [`${transformation.name}: FP`, ...flagged],
    )
  }
  console.log(formatTable(header, rows))
}

/** Prints how many entries of published lists of profanity each detector flags. */
async function compareCoverage(
  group: Exclude<Group, "mixed">,
  detectors: Detector[],
  header: string[],
): Promise<void> {
  const lists = await readCoverageLists(group)
  console.log(
    "\nPublished lists of profanity, as the entries each detector flags; the lists also contain words that are not profanity under the policy of swearkit, such as sexual vocabulary:\n",
  )
  console.log(
    formatTable(
      header,
      lists.map(list => countFlagged(`${list.name}: found`, list.words, detectors)),
    ),
  )
}

/** Prints how many words of the Hunspell dictionaries each detector flags, by their classification in `scripts/evaluation/dictionaries/`. */
async function compareDictionaries(
  names: DictionaryName[],
  detectors: Detector[],
  header: string[],
): Promise<void> {
  console.log(
    "\nWords of Hunspell dictionaries: false positives among ordinary words, profane words found, and contested words flagged, unscored; the profane and contested words are those that at least one detector flags:\n",
  )
  const dictionaries = await Promise.all(names.map(readDictionary))
  console.log(
    formatTable(
      header,
      dictionaries.flatMap(dictionary => [
        countFlagged(`${dictionary.name} ordinary: FP`, dictionary.ordinary, detectors),
        countFlagged(`${dictionary.name} profane: found`, dictionary.profane, detectors),
        countFlagged(`${dictionary.name} contested: flagged`, dictionary.contested, detectors),
      ]),
    ),
  )
  for (const dictionary of dictionaries) {
    printSwearkitWords(`ordinary words of ${dictionary.name}`, dictionary.ordinary, detectors[0]!)
    printSwearkitWords(
      `profane words of ${dictionary.name}`,
      dictionary.profane,
      detectors[0]!,
      true,
    )
  }
}

/** Prints how many personal names each detector flags. */
async function compareNames(group: Group, detectors: Detector[], header: string[]): Promise<void> {
  const lists = [
    ...(group === "en" || group === "mixed"
      ? [{ name: "namekit en given names", names: await readNamekitNames("en") }]
      : []),
    ...(group === "ru" || group === "mixed"
      ? [{ name: "namekit ru given names", names: await readNamekitNames("ru") }]
      : []),
    ...(group === "en" || group === "mixed"
      ? [{ name: "US census family names", names: await readCensusSurnames() }]
      : []),
  ]
  console.log("\nPersonal names, capitalized, as false positives:\n")
  console.log(
    formatTable(
      header,
      lists.map(list => countFlagged(`${list.name}: FP`, list.names, detectors)),
    ),
  )
  for (const list of lists) printSwearkitWords(list.name, list.names, detectors[0]!)
}

/** Prints how each detector does on real-world comments that annotators labelled. */
async function compareComments(detectors: Detector[], header: string[]): Promise<void> {
  const { obscene, clean } = await readJigsawComments()
  console.log(
    "\nComments of Wikipedia talk pages from the Jigsaw Toxic Comment Classification Challenge: of those that annotators labelled obscene, how many a detector flags, and of those that they labelled with no kind of toxicity, how many it flags; annotators labelled insults such as `idiot` as obscene too, and comments without toxicity may contain mild profanity:\n",
  )
  console.log(
    formatTable(header, [
      countFlagged("obscene: found", obscene, detectors),
      countFlagged("clean: flagged", clean, detectors),
    ]),
  )
}

/** Prints the comparison of the detectors of a group. */
async function compareGroup(group: Group): Promise<void> {
  const detectors = await loadDetectors(group)
  const header = ["", ...detectors.map(formatName)]
  console.log(`\n## ${group}\n`)
  compareExamples(group, detectors, header)
  await compareSamples(group, detectors, header)
  if (group !== "mixed") await compareCoverage(group, detectors, header)
  await compareDictionaries(
    group === "en" ? ["en_US"] : group === "ru" ? ["ru_RU"] : ["en_US", "ru_RU"],
    detectors,
    header,
  )
  await compareNames(group, detectors, header)
  if (group === "en") await compareComments(detectors, header)

  console.log("\nSize of the minified browser bundle after gzip, in KiB:\n")
  const sizes: string[] = []
  // The modules are written to the cache, so that their imports resolve to the compared packages.
  for (const { bundle, assets } of detectors)
    sizes.push(((await measureBundle(bundle, cacheDir, assets)) / 1024).toFixed(1))
  console.log(formatTable(header, [["size", ...sizes]]))
}

await installPackages()
const groups = process.argv.slice(2) as Group[]
for (const group of groups.length ? groups : (["en", "ru", "mixed"] as const)) {
  await compareGroup(group)
}
