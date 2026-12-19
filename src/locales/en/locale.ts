import type { Locale, LocaleMatch, ProfanityLevel } from "../../locale"
import { matchStretchedWord } from "../../words"

import { normalizeWord } from "./normalize"
import { isName, matchRules } from "./rules"

// An English word is a word of letters, as `letterWordPattern` describes, that may also have digits and symbols for letters between its letters, as in `sh1t` and `a$$hole`, and `@` or `$` before it or `$` after it, as in `@ss` and `a$$`.
// Digits at the edges of a word stay out of it, so that model numbers such as `A55` do not read as `ass`, and a digit or symbol joins only when a letter follows it, after marks at most; the digit of a keycap emoji, such as `1️⃣`, never joins, so that it separates the words around it.
// Unlike in `letterWordPattern`, the zero-width space joins letters too, because English text has no use for it inside a word, while writers insert it to evade filters, as in `f\u200buck`.
// The lookbehind before `@` and `$` starts a word only at the first of them, so that a long run of them takes linear time.
const wordSource =
  "(?<![@$])[@$]*\\p{L}[\\p{L}\\p{M}]*(?:(?:\\p{Cf}+[\\p{L}\\p{M}]|[013457@$!]+(?!\\uFE0F?\\u20E3)\\p{M}*\\p{L})[\\p{L}\\p{M}]*)*\\$*"

// Letters spelled out one by one with the same separator, as in `f u c k` and `s.h.i.t`, when each of them stands alone and there are at least three; the group captures the separator.
const spelledSource = "\\p{L}([ ._*-])\\p{L}(?:\\1\\p{L})+(?![\\p{L}\\p{M}])"

// A word, or a group of spelled-out letters, which starts where no letter ends; the combining keycap mark of an emoji such as `1️⃣` ends the emoji rather than a letter, so a group can start after it.
const wordPattern = /* @__PURE__ */ new RegExp(
  `(?:(?<![\\p{L}\\p{M}])|(?<=\\u20E3))${spelledSource}|${wordSource}`,
  "gu",
)

// The first word in a string, which leaves out digits at its edges.
const firstWordPattern = /* @__PURE__ */ new RegExp(wordSource, "u")

// A group of spelled-out letters that starts at the position of `lastIndex`.
const spelledPatternAtIndex = /* @__PURE__ */ new RegExp(spelledSource, "uy")

// The last letter of a word when a digit or symbol joins it, as `s` in `Hi!s`; the lookbehind keeps the time linear in a long run of digits.
const lastJoinedLetter = /(?<=[013457@$!])\p{L}$/u

// The parts of a word between its exclamation marks.
const exclamationPartPattern = /[^!]+/gu

// Letters that are English words by themselves, after normalization, which a writer can put before or after a word spelled out letter by letter, as in `I f u c k e d up`.
const singleLetterWord = /^[ai]$/u

/** Returns the level of a normalized English word, also when its letters are stretched, as in `fuuuck`. */
function matchNormalizedWord(normalizedWord: string): ProfanityLevel | undefined {
  return matchStretchedWord(normalizedWord, matchRules)
}

/**
 * Returns the level of an English word as written in a text, or `undefined` when it is not profane.
 *
 * A word that does not match is tried again without `@` and `$` at its start and `$` at its end, so that a mention such as `@dickhead` matches, unless the rest is a name, as in `@Dick`.
 */
function matchWord(word: string): ProfanityLevel | undefined {
  const normalized = normalizeWord(word)
  if (isName(word, normalized)) return undefined
  const level = matchNormalizedWord(normalized)
  if (level) return level
  // The lookbehind starts the run of `$` at its first character, so that a long run takes linear time.
  const trimmed = word.replaceAll(/^[@$]+|(?<!\$)\$+$/gu, "")
  return trimmed !== word && trimmed ? matchWord(trimmed) : undefined
}

/**
 * Yields the profane word in a group of letters spelled out one by one, such as `f u c k`, if one matches.
 *
 * Drops a letter that is a word by itself at either edge, `a` or `I`, when the rest still matches, so that `I f u c k you` matches `f u c k` and `s h i t a lot` matches `s h i t`.
 */
function* matchSpelledWord(word: string, index: number, separator: string): Generator<LocaleMatch> {
  // Only the edges of the group matter, so the group is not split into its letters: the separator has one code unit, while a letter can have two.
  const firstEnd = word.indexOf(separator)
  const lastStart = word.lastIndexOf(separator) + 1
  let letterCount = 1
  for (let i = firstEnd; i >= 0; i = word.indexOf(separator, i + 1)) letterCount++
  const isSingleLetterWord = (letter: string) => singleLetterWord.test(normalizeWord(letter))
  const starts = isSingleLetterWord(word.slice(0, firstEnd)) ? [firstEnd + 1, 0] : [0]
  const ends = isSingleLetterWord(word.slice(lastStart))
    ? [lastStart - 1, word.length]
    : [word.length]
  for (const start of starts) {
    for (const end of ends) {
      // A match needs at least three letters, as the group does.
      if (letterCount - (start > 0 ? 1 : 0) - (end < word.length ? 1 : 0) < 3) continue
      const span = word.slice(start, end)
      const level = matchWord(span)
      if (level) {
        yield { word: span, index: index + start, level }
        return
      }
    }
  }
}

/**
 * Yields the matches within a word containing exclamation marks, reading each mark as punctuation between words, as in `Сука!Fuck` and `you!b!tch`, or as the letter `i`, as in `b!tch`.
 *
 * Each part between exclamation marks matches as a text of its own, so that a digit at its edge stays out of a word, as in `1Fuck`.
 * Several consecutive parts match together as one word only when none of them has a match of its own, so that a profane part does not take its neighbors with it, as `fuck` in `fuck!you` and `Fuck` in `Привет!Fuck`.
 * The parts that can match together come from a window of three consecutive parts, longest first, which keeps the time linear.
 *
 * With `limit`, a position in the word, the function stops at the first part that ends after it and returns the position from which the parts are not matched yet.
 * The matches before the returned position do not depend on the word after `limit`.
 */
function* matchExclamationParts(
  word: string,
  index: number,
  limit = word.length,
): Generator<LocaleMatch, number> {
  const parts = word.matchAll(exclamationPartPattern)
  const window: { start: number; end: number; matches: LocaleMatch[] }[] = []
  let stop: number | undefined
  const fill = () => {
    while (window.length < 3) {
      const next = parts.next()
      if (next.done) return
      const start = next.value.index
      const end = start + next.value[0].length
      if (end > limit) {
        // The parts of the window can join the part after the limit, so they are not matched either.
        stop = window[0]?.start ?? start
        return
      }
      window.push({ start, end, matches: [...matchText(next.value[0], index + start)] })
    }
  }
  fill()
  while (window.length && stop === undefined) {
    let taken = 1
    if (window[0]!.matches.length) yield* window[0]!.matches
    else {
      // A piece of several parts ends before the first part with a match of its own.
      const firstProfane = window.findIndex(part => part.matches.length)
      for (let count = firstProfane < 0 ? window.length : firstProfane; count > 1; count--) {
        const piece = word.slice(window[0]!.start, window[count - 1]!.end)
        // The word of the piece leaves out the digits at its edges, as `1` in `1b!tch`.
        const found = firstWordPattern.exec(piece)
        const level = found ? matchWord(found[0]) : undefined
        if (level) {
          yield { word: found![0], index: index + window[0]!.start + found!.index, level }
          taken = count
          break
        }
      }
    }
    window.splice(0, taken)
    fill()
  }
  return stop ?? word.length
}

/**
 * Yields the matches of a text, or of a part of a text that starts at `offset`.
 *
 * A letter after a digit or symbol at the end of a word starts a profane spelled-out word instead, as `s` in `Hi!s.h.i.t`.
 * The word keeps the letter when a match of the word ends with it, as `sh1t` in `sh1t f u c k` does.
 */
function* matchText(text: string, offset: number): Generator<LocaleMatch> {
  // A copy of the pattern, whose position moves back to a letter that starts a spelled-out word.
  const pattern = new RegExp(wordPattern)
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    const { 0: word, 1: separator, index } = match
    if (separator) {
      yield* matchSpelledWord(word, offset + index, separator)
      continue
    }
    const letterIndex = lastJoinedLetter.exec(word)?.index
    if (letterIndex !== undefined) {
      spelledPatternAtIndex.lastIndex = index + letterIndex
      const group = spelledPatternAtIndex.exec(text)
      if (group && !matchSpelledWord(group[0], 0, group[1]!).next().done) {
        const start = offset + index
        // The word without the letter ends before the digits and symbols before the letter, apart from `$` at its end, as in `a$$!s h i t`; `@` before a single letter, as in `@s.h.i.t`, leaves no word.
        const restEnd = firstWordPattern.exec(word.slice(0, letterIndex))?.[0].length ?? 0
        // The word has the same matches with the letter and without it up to its last parts, so these matches are yielded one by one before the letter is decided.
        const tailStart = yield* matchExclamationParts(word, start, restEnd)
        const tail = [...matchExclamationParts(word.slice(tailStart), start + tailStart)]
        const last = tail[tail.length - 1]
        if (last && last.index + last.word.length === start + word.length) {
          yield* tail
          continue
        }
        yield* matchExclamationParts(word.slice(tailStart, restEnd), start + tailStart)
        pattern.lastIndex = index + letterIndex
        continue
      }
    }
    yield* matchJoinedWord(word, offset + index)
  }
}

/** Yields the matches of a word other than spelled-out letters, which starts at `index`. */
function* matchJoinedWord(word: string, index: number): Generator<LocaleMatch> {
  if (word.includes("!")) {
    yield* matchExclamationParts(word, index)
    return
  }
  const level = matchWord(word)
  if (level) yield { word, index, level }
}

/**
 * The English locale: English profanity in Latin script, with inflections, compounds, stretched and spelled-out letters, leetspeak, and lookalike letters of other scripts.
 *
 * Words consist of letters, with digits and symbols for letters between them.
 */
export const en: Locale = {
  code: "en",
  matchProfanity: text => matchText(text, 0),
}
