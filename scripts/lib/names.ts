// Reads lists of personal names, which the evaluation checks for false positives.

import { join } from "node:path"

import { cacheDir, readCachedFile, readCachedText } from "./cache"
import { parseCsv } from "./csv"

// A commit rather than a branch, so that the result of a run does not change with the names.
const namekitCommit = "62fd93b60ce50f565644991e235eddaca4c3e831"

/** The SHA-256 checksums of the name files of namekit at `namekitCommit`. */
const namekitChecksums = {
  en: "cce78979aae216811466fd8e0ee3d9ec1c8776f1f8d8104b745dd2154be607bc",
  ru: "b5dcfb9a712d437449dc2050b52275594fb9bfd41af77dcc5de85b48c14db7b2",
}

/** Capitalizes each part of a name, as names are written in a text, such as `Анна-Мария`. */
function capitalizeName(name: string): string {
  return name.replaceAll(
    /(^|-)(\p{L})/gu,
    (_, start: string, letter: string) => start + letter.toUpperCase(),
  )
}

/**
 * Returns the capitalized given names of a locale of namekit, `en` or `ru`, downloading its data to the cache on the first run.
 *
 * The English names are the 4000 most frequent given names of US births since 1940 from the Social Security Administration, and the Russian ones the Cyrillic given names of Wikidata, both with the curated lists of namekit.
 */
export async function readNamekitNames(locale: "en" | "ru"): Promise<string[]> {
  const source = await readCachedText(
    `names/namekit-${locale}-${namekitCommit}.ts`,
    `https://raw.githubusercontent.com/IlyaSemenov/namekit/${namekitCommit}/src/locales/${locale}/names.generated.ts`,
    namekitChecksums[locale],
  )
  // The file is read as data, without running code of another repository.
  const fields = [...source.matchAll(/export const (?:male|female|unisex)\s*=\s*"([^"]+)"/gu)]
  if (fields.length !== 3) throw new Error("Unexpected format of the namekit data")
  return [...new Set(fields.flatMap(field => field[1]!.split("|")))].map(capitalizeName).sort()
}

/**
 * Returns the capitalized family names of the 2010 United States census that at least 100 people bear, downloading them to the cache on the first run.
 *
 * The list contains family names that are also profane words, such as `Cock` and `Wanker`.
 */
export async function readCensusSurnames(): Promise<string[]> {
  const path = "names/census-2010-surnames.zip"
  await readCachedFile(
    path,
    "https://www2.census.gov/topics/genealogy/2010surnames/names.zip",
    "117c41cb4668727b7627b2845b6df3f83eb2a22a1813f42c0ff4bdcab86de135",
  )
  const unzip = Bun.spawnSync(["unzip", "-p", join(cacheDir, path), "Names_2010Census.csv"])
  if (unzip.exitCode !== 0) throw new Error(`Failed to unzip ${path}: ${unzip.stderr.toString()}`)
  return (
    parseCsv(unzip.stdout.toString())
      .map(({ name = "" }) => name)
      // The last record counts the names that the list leaves out.
      .filter(name => /^[A-Z]+$/u.test(name))
      .map(name => name[0] + name.slice(1).toLowerCase())
  )
}
