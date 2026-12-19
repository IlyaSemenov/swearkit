// Reads published lists of profanity, which the comparison measures dictionary coverage on.

import { createRequire } from "node:module"
import { join } from "node:path"

import { readCachedText } from "../lib/cache"
import { parseCsv } from "../lib/csv"

import type { Group } from "./detectors"
import { cacheDir } from "./detectors"

/** A named list of profane words or phrases. */
export interface CoverageList {
  name: string
  words: string[]
}

const requireCompared = createRequire(join(cacheDir, "package.json"))

// The Cyrillic letters that the list with a Latin letter replaces, with their Latin lookalikes.
const latinLookalikes: Record<string, string> = {
  а: "a",
  е: "e",
  о: "o",
  р: "p",
  с: "c",
  у: "y",
  х: "x",
}

// A commit rather than a branch, so that the result of a run does not change with the list.
const ldnoobwUrl =
  "https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/5faf2ba42d7b1c0977169ec3611df25a3c08eb13"
const ldnoobwChecksums = {
  en: "af851ecef1d5f212caba17339b12ac39cc2fef7d78c74876f67237644fcee8bd",
  ru: "2598adabd2b761733d72a68d8ee4fcc1d2c38f2f85b6ff489985c6ce1d93bf75",
}

/** Returns the entries of the LDNOOBW list of a language, which mixes profanity with sexual vocabulary and brand names. */
async function readLdnoobw(language: "en" | "ru"): Promise<string[]> {
  const text = await readCachedText(
    `lists/ldnoobw-${language}.txt`,
    `${ldnoobwUrl}/${language}`,
    ldnoobwChecksums[language],
  )
  return text
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean)
}

/**
 * Returns the English lists of Surge AI, by the mean severity that its labelers rated, with obfuscated spellings, such as `@ssfvcker`, as a list of their own.
 *
 * The original repository is gone, so the list is read from the last commit of a fork.
 */
async function readSurgeLists(): Promise<CoverageList[]> {
  const text = await readCachedText(
    "lists/surge-ai-profanity-en.csv",
    "https://raw.githubusercontent.com/fullfacing/profanity/77dabf36454fd9b0f85c777c2808d416bc41f797/profanity_en.csv",
    "45214f1e4522a1c36cee7efa94440fce4188871db105abeb93d9dfe8c66feb6a",
  )
  const records = parseCsv(text)
  const isPlain = (entry: string) => /^[a-z]+(?:[ '-][a-z]+)*$/iu.test(entry)
  const severities = ["Severe", "Strong", "Mild"]
  return [
    ...severities.map(severity => ({
      name: `Surge AI, ${severity.toLowerCase()}`,
      words: records
        .filter(record => record.severity_description === severity && isPlain(record.text!))
        .map(record => record.text!),
    })),
    {
      name: "Surge AI, obfuscated",
      words: records.filter(record => !isPlain(record.text!)).map(record => record.text!),
    },
  ]
}

/** Returns the lists of profane words of a group of samples. */
export async function readCoverageLists(group: Exclude<Group, "mixed">): Promise<CoverageList[]> {
  if (group === "ru") {
    const { flatWords } = requireCompared("russian-bad-words") as { flatWords: string[] }
    // The dictionary also lists grammatical labels in English and repeats identical forms.
    const words = [...new Set(flatWords.filter(word => /^[а-яё]+$/u.test(word)))].sort()
    const replacedLetter = new RegExp(`[${Object.keys(latinLookalikes).join("")}]`, "u")
    const ldnoobw = await readLdnoobw("ru")
    return [
      // leo-profanity loads this dictionary for Russian, so it finds every word by construction.
      { name: "russian-bad-words 0.5.0", words },
      {
        name: "the same with one Latin lookalike",
        words: words
          .filter(word => replacedLetter.test(word))
          .map(word => word.replace(replacedLetter, letter => latinLookalikes[letter]!)),
      },
      {
        name: "LDNOOBW ru, Cyrillic",
        words: ldnoobw.filter(entry => /\p{Script=Cyrillic}/u.test(entry)),
      },
      {
        name: "LDNOOBW ru, transliterated",
        words: ldnoobw.filter(entry => !/\p{Script=Cyrillic}/u.test(entry)),
      },
    ]
  }
  return [...(await readSurgeLists()), { name: "LDNOOBW en", words: await readLdnoobw("en") }]
}
