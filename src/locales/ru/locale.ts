import { defineLocale, type ProfanityLevel } from "../../locale"
import { matchStretchedWord } from "../../words"

import { normalizeWord } from "./normalize"
import { matchRules } from "./rules"

/** Returns the level of a Russian word as written in a text, or `undefined` when it is not profane, also when its letters are stretched, as in `сууука`. */
function matchWord(word: string): ProfanityLevel | undefined {
  return matchStretchedWord(normalizeWord(word), matchRules)
}

/**
 * The Russian locale: mat and other Russian profanity in Cyrillic, with prefixes and endings, Latin lookalike letters, stress marks, and stretched letters.
 *
 * Words consist of letters, so that digits and symbols separate them.
 */
export const ru = /* @__PURE__ */ defineLocale({ code: "ru", matchWord })
