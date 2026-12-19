// Prints how swearkit handles the evaluation samples of `scripts/evaluation/`, with the texts it gets wrong; `contributing/development/evaluation.md` describes how to read the result.
//
// Usage: bun scripts/evaluate.ts

import { createDetector } from "../src/index"
import { en, ru } from "../src/locales/index"

import {
  collectCleanWords,
  collectProfaneWords,
  findWordMismatches,
  formatScore,
  readSuites,
  scoreCases,
  unscoredSuites,
} from "./lib/samples"
import { englishTransformations, russianTransformations } from "./lib/transformations"

const groups = [
  { group: "en", locales: [en], transformations: englishTransformations },
  { group: "ru", locales: [ru], transformations: russianTransformations },
  { group: "mixed", locales: [ru, en], transformations: [] },
]

for (const { group, locales, transformations } of groups) {
  const { hasProfanity, findAllProfanity } = createDetector(locales)
  const suites = await readSuites(group)
  console.log(`\n${group}:`)
  for (const suite of suites) {
    if (unscoredSuites.has(suite.name)) {
      const flagged = suite.cases.filter(({ text }) => hasProfanity(text))
      console.log(`  ${suite.name}: ${flagged.length}/${suite.cases.length} flagged, unscored`)
      continue
    }
    const score = scoreCases(suite.cases, hasProfanity)
    // Texts that the detector misses entirely are listed as missed already.
    const mismatches = findWordMismatches(suite.cases, findAllProfanity).filter(
      ({ found }) => found.length,
    )
    const words = mismatches.length
      ? `, word or position mismatches in ${mismatches.length}/${score.profane}`
      : ""
    console.log(`  ${suite.name}: ${formatScore(score)}${words}`)
    for (const { text } of score.missed) console.log(`    missed: ${JSON.stringify(text)}`)
    for (const { testCase, found } of mismatches) {
      const words = found.map(({ word, index }) => `${index}:${word}`)
      console.log(`    mismatch: ${JSON.stringify(testCase.text)}, found ${JSON.stringify(words)}`)
    }
    for (const { text } of score.flagged) console.log(`    flagged: ${JSON.stringify(text)}`)
  }
  const profaneWords = collectProfaneWords(suites)
  const cleanWords = collectCleanWords(suites).filter(word => !hasProfanity(word))
  for (const transformation of transformations) {
    const missed = profaneWords
      .map(transformation.apply)
      .filter(word => word !== undefined && !hasProfanity(word))
    const flagged = cleanWords
      .map(transformation.apply)
      .filter(word => word !== undefined && hasProfanity(word))
    if (missed.length || flagged.length) {
      console.log(
        `  ${transformation.name}: missed ${JSON.stringify(missed)}, flagged ${JSON.stringify(flagged)}`,
      )
    }
  }
}
