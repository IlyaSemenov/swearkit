// Sets up swearkit and the compared packages for the samples of each group, in configurations that a user of each package would choose for the language.

import { copyFile, mkdir, rm } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"

import * as russianProfanity from "russian-profanity"

import { createDetector } from "../../src/index"
import { en, ru } from "../../src/locales/index"
import { cacheDir as projectCacheDir } from "../lib/cache"

/** A detector under comparison: whether a text has profanity, and the text with profanity censored. */
export interface Detector {
  name: string
  has: (text: string) => boolean
  censor: (text: string) => string
  /** The source of a module that sets the package up as `has` and `censor` do, which the size of the package is measured on. */
  bundle: string
  /** Files that the package loads at runtime besides its code, such as a WebAssembly module, whose size counts with it. */
  assets?: string[]
  /** Clears the results that the package caches by text, which the benchmark clears before each call so that it does not measure cache hits of its repeated texts. */
  clearCache?: () => void
}

/** The groups of samples, by the languages of `scripts/evaluation/`. */
export type Group = "en" | "ru" | "mixed"

export const cacheDir = join(projectCacheDir, "compare")
// Resolves the compared packages from the cache rather than from the dependencies of the project.
const requireCompared = createRequire(join(cacheDir, "package.json"))
const srcDir = join(import.meta.dir, "../../src")

/**
 * Installs the compared packages to the cache with `npm ci` from the lockfile next to this script, when the cache lacks a complete installation of that lockfile.
 *
 * The copy of the lockfile that marks a complete installation is written only after `npm ci` succeeds, so that an interrupted installation is repeated.
 */
export async function installPackages(): Promise<void> {
  const lockfile = await Bun.file(join(import.meta.dir, "package-lock.json")).text()
  const marker = Bun.file(join(cacheDir, "installed-package-lock.json"))
  if ((await marker.exists()) && (await marker.text()) === lockfile) return
  await rm(marker.name!, { force: true })
  await mkdir(cacheDir, { recursive: true })
  for (const file of ["package.json", "package-lock.json"]) {
    await copyFile(join(import.meta.dir, file), join(cacheDir, file))
  }
  const install = Bun.spawnSync(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"], {
    cwd: cacheDir,
    stdout: "inherit",
    stderr: "inherit",
  })
  if (install.exitCode !== 0) throw new Error("Failed to install the compared packages")
  await Bun.write(marker, lockfile)
}

/** Returns the version of a compared package, which the tables name. */
export function getVersion(name: string): string {
  return (requireCompared(`${name}/package.json`) as { version: string }).version
}

/** Creates the swearkit detector of a group. */
function createSwearkit(group: Group): Detector {
  const locales = group === "en" ? [en] : group === "ru" ? [ru] : [ru, en]
  const codes = locales.map(locale => locale.code).join(", ")
  const { hasProfanity, censorProfanity } = createDetector(locales)
  return {
    name: "swearkit",
    has: hasProfanity,
    censor: text => censorProfanity(text),
    bundle: `import { createDetector } from ${JSON.stringify(join(srcDir, "index.ts"))}; import { ${codes} } from ${JSON.stringify(join(srcDir, "locales/index.ts"))}; export default createDetector([${codes}])`,
  }
}

/** Loads the compared packages and returns the detectors of a group, swearkit first. */
export async function loadDetectors(group: Group): Promise<Detector[]> {
  const { flatWords } = requireCompared("russian-bad-words") as { flatWords: string[] }

  // leo-profanity keeps one global word list, so each detector loads its own words before each call.
  const leo = requireCompared("leo-profanity")
  const leoWords = {
    en: [...leo.getDictionary("en")] as string[],
    ru: flatWords,
  }
  const createLeo = (languages: ("en" | "ru")[]): Detector => {
    const words = languages.flatMap(language => leoWords[language])
    const useWords = () => {
      if (leo.words !== words) {
        leo.clearList()
        leo.add(words)
        leo.words = words
      }
    }
    return {
      name: "leo-profanity",
      has: text => (useWords(), leo.check(text)),
      censor: text => (useWords(), leo.clean(text)),
      bundle: [
        `import leo from "leo-profanity"`,
        ...(languages.includes("ru") ? [`import { flatWords } from "russian-bad-words"`] : []),
        ...(languages.includes("en") ? [] : ["leo.clearList()"]),
        ...(languages.includes("ru") ? ["leo.add(flatWords)"] : []),
        "export default leo",
      ].join("; "),
    }
  }

  const BadWordsNext = requireCompared("bad-words-next")
  const createBadWordsNext = (languages: ("en" | "ru")[]): Detector => {
    const [first, ...rest] = languages.map(language =>
      requireCompared(`bad-words-next/lib/${language}`),
    )
    const filter = new BadWordsNext({ data: first })
    for (const data of rest) filter.add(data)
    return {
      name: "bad-words-next",
      has: text => filter.check(text),
      censor: text => filter.filter(text),
      clearCache: () => filter.clear(),
      bundle: `import BadWordsNext from "bad-words-next"; ${languages.map(language => `import ${language} from "bad-words-next/lib/${language}";`).join(" ")} const filter = new BadWordsNext({ data: ${languages[0]} }); ${languages
        .slice(1)
        .map(language => `filter.add(${language});`)
        .join(" ")} export default filter`,
    }
  }

  const { Profanity } = requireCompared("@2toad/profanity")
  const createToad = (languages: ("en" | "ru")[]): Detector => {
    // Without Unicode word boundaries, the package finds no profanity in Cyrillic words.
    const options = { languages, unicodeWordBoundaries: languages.includes("ru") }
    const filter = new Profanity(options)
    return {
      name: "@2toad/profanity",
      has: text => filter.exists(text),
      censor: text => filter.censor(text),
      bundle: `import { Profanity } from "@2toad/profanity"; export default new Profanity(${JSON.stringify(options)})`,
    }
  }

  // badwords-wasm is an ES module that needs its WebAssembly module before use; its filter loads English and Russian together.
  const badwordsWasmPath = requireCompared.resolve("badwords-wasm")
  const badwordsWasm = await import(badwordsWasmPath)
  const wasmPath = join(dirname(badwordsWasmPath), "badwords_wasm_bg.wasm")
  badwordsWasm.initSync({ module: await Bun.file(wasmPath).bytes() })
  const badwords = new badwordsWasm.ProfanityFilter()
  const wasm: Detector = {
    name: "badwords-wasm",
    has: text => badwords.isProfane(text),
    censor: text => badwords.censor(text, "*"),
    // The default initialization of the module fetches the WebAssembly module, which bundlers emit as a file of its own.
    bundle: `import init, { ProfanityFilter } from "badwords-wasm"; await init(); export default new ProfanityFilter()`,
    assets: [wasmPath],
  }

  if (group === "ru") {
    return [
      createSwearkit(group),
      {
        name: "russian-profanity",
        has: russianProfanity.hasProfanity,
        censor: text => russianProfanity.censorProfanity(text),
        bundle: `export { censorProfanity, hasProfanity } from "russian-profanity"`,
      },
      createLeo(["ru"]),
      createBadWordsNext(["ru"]),
      createToad(["ru"]),
      wasm,
    ]
  }
  if (group === "mixed") {
    return [
      createSwearkit(group),
      createLeo(["en", "ru"]),
      createBadWordsNext(["en", "ru"]),
      createToad(["en", "ru"]),
      wasm,
    ]
  }

  const { RegExpMatcher, TextCensor, englishDataset, englishRecommendedTransformers } =
    requireCompared("obscenity")
  const matcher = new RegExpMatcher({
    ...englishDataset.build(),
    ...englishRecommendedTransformers,
  })
  const textCensor = new TextCensor()
  const { Filter } = await import(requireCompared.resolve("bad-words"))
  const badWords = new Filter()
  return [
    createSwearkit(group),
    {
      name: "obscenity",
      has: text => matcher.hasMatch(text),
      censor: text => textCensor.applyTo(text, matcher.getAllMatches(text)),
      bundle: `import { RegExpMatcher, TextCensor, englishDataset, englishRecommendedTransformers } from "obscenity"; export const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers }); export const censor = new TextCensor()`,
    },
    {
      name: "bad-words",
      has: text => badWords.isProfane(text),
      // `clean` keeps the state of a global regular expression between calls, so each call gets a filter of its own to measure the list rather than that defect.
      censor: text => new Filter().clean(text),
      bundle: `import { Filter } from "bad-words"; export default new Filter()`,
    },
    createLeo(["en"]),
    createBadWordsNext(["en"]),
    createToad(["en"]),
    wasm,
  ]
}
