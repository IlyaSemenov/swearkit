import { describe, expect, test } from "bun:test"

import { defineLocale, type LocaleMatch } from "./locale"

/** Returns the matches of a locale as pairs of the word and its position. */
function toPairs(matches: Iterable<LocaleMatch>) {
  return [...matches].map(({ word, index }) => [word, index])
}

describe("defineLocale", () => {
  const frak = defineLocale({
    code: "x-frak",
    matchWord: word => (word.toLowerCase() === "frak" ? "moderate" : undefined),
  })

  test("yields the words that matchWord matches, with their positions and levels", () => {
    expect([...frak.matchProfanity("Frak, said Starbuck. frak!")]).toEqual([
      { word: "Frak", index: 0, level: "moderate" },
      { word: "frak", index: 21, level: "moderate" },
    ])
    expect(frak.code).toBe("x-frak")
  })

  describe("wordPattern", () => {
    test("reads words by the pattern", () => {
      const hashtags = defineLocale({
        code: "x-hashtag",
        wordPattern: /#\p{L}+/u,
        matchWord: word => (word === "#frak" ? "mild" : undefined),
      })
      expect(toPairs(hashtags.matchProfanity("#frak and frak"))).toEqual([["#frak", 0]])
    })

    test("keeps the flags of the pattern, and reads every word whatever its g, y, and lastIndex", () => {
      const pattern = /frak/giy
      pattern.lastIndex = 5
      const locale = defineLocale({ code: "x-frak", wordPattern: pattern, matchWord: () => "mild" })
      expect(toPairs(locale.matchProfanity("A FRAK and a frak"))).toEqual([
        ["FRAK", 2],
        ["frak", 13],
      ])
      expect(pattern.lastIndex).toBe(5)
    })

    test("reads texts independently, also when their matching interleaves", () => {
      const first = frak.matchProfanity("frak frak")[Symbol.iterator]()
      const second = frak.matchProfanity("x frak")[Symbol.iterator]()
      expect(first.next().value?.index).toBe(0)
      expect(second.next().value?.index).toBe(2)
      expect(first.next().value?.index).toBe(5)
      expect(toPairs(frak.matchProfanity("frak"))).toEqual([["frak", 0]])
    })
  })
})
