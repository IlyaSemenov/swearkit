import { type Locale, type LocaleMatch, type ProfanityLevel, profanityLevels } from "./locale"
import { maskWord } from "./words"

/** A profane word found in a text. */
export interface ProfanityMatch extends LocaleMatch {
  /** The code of the locale that found the word, such as `en`. */
  locale: string
}

/** Options of `createDetector`. */
export interface DetectorOptions {
  /**
   * The strongest level to allow: words of this level and of every weaker one count as ordinary words.
   *
   * By default, no level is allowed, so every profane word is detected.
   *
   * @example
   * createDetector([ru], { allow: "moderate" }) // detects only `strong` words, such as `пиздец`, and allows `жопа` and `сука`
   */
  allow?: ProfanityLevel
}

/** Returns the text that replaces a profane word in `censorProfanity`. */
export type ProfanityReplacer = (word: string, match: ProfanityMatch) => string

/** Functions that find profanity with a fixed set of locales; they do not depend on `this`, so they can be destructured. */
export interface Detector {
  /**
   * Checks whether a text has a profane word.
   *
   * @example
   * hasProfanity("The assistant finished the assessment") // false
   */
  hasProfanity(text: string): boolean
  /**
   * Finds the first profane word in a text, or returns `undefined` when the text has none.
   *
   * @example
   * findProfanity("Начальник заеба́л своими отчётами") // { word: "заеба́л", index: 10, level: "strong", locale: "ru" }
   */
  findProfanity(text: string): ProfanityMatch | undefined
  /**
   * Finds every profane word in a text, in the order they occur.
   *
   * @example
   * findAllProfanity("Holy shit, сука") // [{ word: "shit", index: 5, level: "moderate", locale: "en" }, { word: "сука", index: 11, level: "moderate", locale: "ru" }]
   */
  findAllProfanity(text: string): ProfanityMatch[]
  /**
   * Returns a text with every profane word replaced by what `replace` returns for it.
   *
   * By default, replaces each character of the word with `*`.
   *
   * @example
   * censorProfanity("Я заебался. Fuck this shit!") // "Я ********. **** this ****!"
   * censorProfanity("Fuck this shit!", (word, { level }) => (level === "strong" ? "[censored]" : word)) // "[censored] this shit!"
   */
  censorProfanity(text: string, replace?: ProfanityReplacer): string
}

/**
 * Creates a detector that finds the profanity of the given locales.
 *
 * Throws when `locales` is empty or `allow` is not a profanity level.
 *
 * @example
 * const { hasProfanity, censorProfanity } = createDetector([en, ru])
 */
export function createDetector(
  locales: readonly Locale[],
  options: DetectorOptions = {},
): Detector {
  if (!locales.length) throw new Error("createDetector needs at least one locale.")
  const { allow } = options
  // The lowest rank of a detected match: the one after the allowed level, or 0 without `allow`; allowing `strong` makes it the number of levels, so that no match is detected.
  const minRank = allow === undefined ? 0 : profanityLevels.indexOf(allow) + 1
  if (minRank === 0 && allow !== undefined) {
    throw new Error(
      `Invalid allow ${JSON.stringify(allow)}: expected one of ${profanityLevels.join(", ")}.`,
    )
  }
  // A copy, so that changing the array after creating the detector does not change it.
  const detectorLocales = [...locales]
  const matchText = (text: string) =>
    mergeMatches(detectorLocales.map(locale => matchLocale(locale, text, minRank)))
  return {
    hasProfanity: text => !matchText(text).next().done,
    findProfanity(text) {
      const next = matchText(text).next()
      return next.done ? undefined : next.value
    },
    findAllProfanity: text => [...matchText(text)],
    censorProfanity(text, replace = maskWord) {
      let result = ""
      let end = 0
      for (const match of matchText(text)) {
        // The end is taken before `replace`, which receives the match and could change it.
        const { index, word } = match
        result += text.slice(end, index) + replace(word, match)
        end = index + word.length
      }
      return result + text.slice(end)
    },
  }
}

/** Yields the matches of a locale in a text whose level ranks at least `minRank`, with the code of the locale. */
function* matchLocale(locale: Locale, text: string, minRank: number): Generator<ProfanityMatch> {
  for (const { word, index, level } of locale.matchProfanity(text)) {
    if (profanityLevels.indexOf(level) >= minRank) yield { word, index, level, locale: locale.code }
  }
}

/**
 * Merges the matches of several locales, each in the order of their positions, into one sequence in that order without overlaps.
 *
 * Of overlapping matches, the one that starts first wins, then the longer one, then the one of the stronger level, then the one whose locale code sorts first, so that the order of the locales never changes the result.
 * Takes the matches of each locale lazily, so that the first match costs only the words up to the first match of each locale that the allowed level does not drop, or all its words when there is none.
 */
function* mergeMatches(sources: Generator<ProfanityMatch>[]): Generator<ProfanityMatch> {
  if (sources.length === 1) {
    yield* sources[0]!
    return
  }
  const heads = sources.map(source => source.next())
  let end = 0
  for (;;) {
    let best: ProfanityMatch | undefined
    let bestSource = -1
    for (const [i, source] of sources.entries()) {
      // A match that starts before the end of the last one overlaps it or the matches before it.
      while (!heads[i]!.done && heads[i]!.value.index < end) heads[i] = source.next()
      const head = heads[i]!
      if (!head.done && (!best || precedes(head.value, best))) {
        best = head.value
        bestSource = i
      }
    }
    if (!best) return
    // The end is taken before yielding, because the consumer receives the match and could change it.
    end = best.index + best.word.length
    yield best
    heads[bestSource] = sources[bestSource]!.next()
  }
}

/** Checks whether a match wins over another that overlaps it, as `mergeMatches` describes. */
function precedes(match: ProfanityMatch, other: ProfanityMatch): boolean {
  return (
    (match.index - other.index ||
      other.word.length - match.word.length ||
      profanityLevels.indexOf(other.level) - profanityLevels.indexOf(match.level) ||
      (match.locale < other.locale ? -1 : match.locale > other.locale ? 1 : 0)) < 0
  )
}
