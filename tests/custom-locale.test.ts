import { describe, expect, test } from "bun:test"

import { createDetector, defineLocale, type Locale } from "swearkit"
import { en } from "swearkit/locales"

describe("a custom locale", () => {
  // Words of a made-up language, written as a package user would write them: `frak` and its forms.
  const brand = defineLocale({
    code: "x-frak",
    matchWord: word => (/^frak(?:s|ked|king)?$/iu.test(word) ? "moderate" : undefined),
  })

  test("adds its words to the built-in locales", () => {
    const { findAllProfanity } = createDetector([en, brand])
    expect(findAllProfanity("Frakking shit")).toEqual([
      { word: "Frakking", index: 0, level: "moderate", locale: "x-frak" },
      { word: "shit", index: 9, level: "moderate", locale: "en" },
    ])
  })

  test("may find profanity in its own way", () => {
    // A locale of a language written without spaces finds words inside a run of letters.
    const unspaced: Locale = {
      code: "x-unspaced",
      *matchProfanity(text) {
        for (const { index } of text.matchAll(/frak/gu))
          yield { word: "frak", index, level: "strong" }
      },
    }
    expect(createDetector([unspaced]).censorProfanity("oldfrakword")).toBe("old****word")
  })
})
