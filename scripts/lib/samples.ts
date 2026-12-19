// Reads the hand-selected evaluation samples of `scripts/evaluation/`, whose format `scripts/evaluation/README.md` describes, and scores detectors on them.

import { readdir, readFile } from "node:fs/promises"
import { join } from "node:path"

/** A case of an evaluation suite: a text and the profane words that a detector should find in it. */
export interface Case {
  text: string
  profane: string[]
  /** The positions of the profane words in the text, in their order, when the case marks them. */
  indices?: number[]
}

/** The cases of one file of `scripts/evaluation/<group>/`, named after the file. */
export interface Suite {
  name: string
  cases: Case[]
}

/** Suites whose cases the evaluation reports without scoring, because detectors classify them by policy. */
export const unscoredSuites = new Set(["contested"])

const samplesDir = join(import.meta.dir, "../evaluation")

/** Parses one line of a suite into a case, decoding `\uXXXX` and taking the words in square brackets as profane. */
export function parseCase(line: string): Case {
  const decoded = line.replaceAll(/\\u([\da-f]{4})/giu, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16)),
  )
  const marks = [...decoded.matchAll(/\[([^\]]+)\]/gu)]
  return {
    text: decoded.replaceAll(/\[([^\]]+)\]/gu, "$1"),
    profane: marks.map(match => match[1]!),
    // Each earlier mark has removed its two brackets from the text.
    indices: marks.map((match, order) => match.index - 2 * order),
  }
}

/** Reads the suites of a group of `scripts/evaluation/`, such as `en`, in the order of their names. */
export async function readSuites(group: string): Promise<Suite[]> {
  const dir = join(samplesDir, group)
  const files = (await readdir(dir)).filter(file => file.endsWith(".txt")).sort()
  return Promise.all(
    files.map(async file => ({
      name: file.replace(/\.txt$/u, ""),
      cases: (await readFile(join(dir, file), "utf8"))
        .split("\n")
        .filter(line => line.trim() && !line.startsWith("#"))
        .map(parseCase),
    })),
  )
}

/** How a detector did on the cases of a suite, by whether it flags each text. */
export interface Score {
  /** The cases with profanity. */
  profane: number
  /** The cases with profanity that the detector does not flag: false negatives. */
  missed: Case[]
  /** The cases without profanity. */
  clean: number
  /** The cases without profanity that the detector flags: false positives. */
  flagged: Case[]
}

/** Scores a detector, which tells whether a text has profanity, on cases. */
export function scoreCases(cases: Case[], has: (text: string) => boolean): Score {
  const score: Score = { profane: 0, missed: [], clean: 0, flagged: [] }
  for (const testCase of cases) {
    const detected = has(testCase.text)
    if (testCase.profane.length) {
      score.profane++
      if (!detected) score.missed.push(testCase)
    } else {
      score.clean++
      if (detected) score.flagged.push(testCase)
    }
  }
  return score
}

/** A profane word that a detector finds, with its position in the text. */
export interface FoundWord {
  word: string
  index: number
}

/** A case with profanity whose marked words a detector does not find exactly, with the words it finds. */
export interface WordMismatch {
  testCase: Case
  found: FoundWord[]
}

/**
 * Returns the cases with marked profanity in which a detector does not find exactly the marked words at their positions.
 *
 * Unlike `scoreCases`, it reports a text in which the detector finds only some of the words, or a word with other boundaries.
 */
export function findWordMismatches(
  cases: Case[],
  findAll: (text: string) => FoundWord[],
): WordMismatch[] {
  const mismatches: WordMismatch[] = []
  for (const testCase of cases) {
    const { text, profane, indices } = testCase
    if (!profane.length || !indices) continue
    const found = findAll(text).map(({ word, index }) => ({ word, index }))
    const exact =
      found.length === profane.length &&
      found.every(({ word, index }, order) => word === profane[order] && index === indices[order])
    if (!exact) mismatches.push({ testCase, found })
  }
  return mismatches
}

/** Formats a score as the counts of false negatives and false positives, such as `FN 2/30, FP 0/10`. */
export function formatScore({ profane, missed, clean, flagged }: Score): string {
  const parts = []
  if (profane) parts.push(`FN ${missed.length}/${profane}`)
  if (clean) parts.push(`FP ${flagged.length}/${clean}`)
  return parts.join(", ")
}

/** Returns the distinct words of the texts of cases without profanity, which synthetic transformations turn into ordinary words that a detector must not flag. */
export function collectCleanWords(suites: Suite[]): string[] {
  const words = suites
    .filter(suite => !unscoredSuites.has(suite.name) && suite.name !== "homonyms")
    .flatMap(suite => suite.cases.filter(testCase => !testCase.profane.length))
    .flatMap(testCase => testCase.text.match(/\p{L}{3,}/gu) ?? [])
  return [...new Set(words)].sort()
}

/** Returns the distinct profane words of the suites of known profanity and its forms, which synthetic transformations obfuscate. */
export function collectProfaneWords(suites: Suite[]): string[] {
  const words = suites
    .filter(suite => suite.name === "profanity" || suite.name === "forms")
    .flatMap(suite => suite.cases.flatMap(testCase => testCase.profane))
  return [...new Set(words)].sort()
}
