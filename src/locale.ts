import { letterWordPattern } from "./words"

/**
 * How strong a profane word is, from the weakest to the strongest.
 *
 * - `mild`: crude words that many audiences accept in casual speech, such as `crap` and `жопа`.
 * - `moderate`: vulgar words and insults that most audiences find offensive, such as `shit`, `bitch`, and `сука`.
 * - `strong`: the strongest taboo words of a language and some slurs, such as `fuck`, `cunt`, and Russian mat.
 */
export type ProfanityLevel = "mild" | "moderate" | "strong"

/** The profanity levels from the weakest to the strongest, so that the position of a level is its rank. */
export const profanityLevels: readonly ProfanityLevel[] = ["mild", "moderate", "strong"]

/** A profane word that a locale finds in a text. */
export interface LocaleMatch {
  /** The word as written in the text, with its case, diacritics, and lookalike letters, such as `Заеба́л`. */
  word: string
  /** The position of the word in the text, in UTF-16 code units, as `String.prototype.slice` counts them. */
  index: number
  /** How strong the word is. */
  level: ProfanityLevel
}

/**
 * The profanity of one language, which a detector combines with other locales.
 *
 * Create a locale with `defineLocale`, or implement this interface to find profanity in a way other than word by word.
 */
export interface Locale {
  /** The code of the language, such as `en` or `ru`, which every match of the locale reports. */
  readonly code: string
  /**
   * Yields the profane words of a text.
   *
   * Must yield them in the order of their positions, without overlaps, and must not depend on previous calls.
   */
  matchProfanity(text: string): Iterable<LocaleMatch>
}

/** What `defineLocale` builds a locale from. */
export interface LocaleDefinition {
  /** The code of the language, such as `en` or `ru`, which every match of the locale reports. */
  code: string
  /**
   * Matches each word of a text that the locale checks.
   *
   * By default, a word starts with a letter, which letters and combining marks follow, and invisible format characters, such as the soft hyphen, join its parts, as `README.md` describes.
   * The locale reads the pattern with its flags and the `g` flag added, without the `y` flag.
   */
  wordPattern?: RegExp
  /**
   * Returns the level of a profane word, or `undefined` for any other word.
   *
   * Receives the word as written in the text: the locale normalizes its case and spelling itself.
   * Must not depend on previous calls.
   */
  matchWord(word: string): ProfanityLevel | undefined
}

/**
 * Creates a locale that checks a text word by word.
 *
 * @example
 * const brand = defineLocale({
 *   code: "x-brand",
 *   matchWord: word => (/^frak/iu.test(word) ? "moderate" : undefined),
 * })
 */
export function defineLocale(definition: LocaleDefinition): Locale {
  const { code, wordPattern = letterWordPattern, matchWord } = definition
  // `matchAll` requires the `g` flag, and the `y` flag would stop it at the first character that starts no word.
  const pattern = new RegExp(wordPattern.source, `${wordPattern.flags.replaceAll(/[gy]/gu, "")}g`)
  return {
    code,
    *matchProfanity(text) {
      // `matchAll` matches on a copy of the pattern, so that the matching of one text does not affect the next.
      for (const { 0: word, index } of text.matchAll(pattern)) {
        const level = matchWord(word)
        if (level) yield { word, index, level }
      }
    },
  }
}
