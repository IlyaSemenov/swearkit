import { describe, expect, test } from "bun:test"

import { createDetector, type ProfanityReplacer } from "./detector"
import { defineLocale, type Locale, type LocaleMatch, type ProfanityLevel } from "./locale"

/** Creates a locale that matches the given lowercase words at their levels. */
function createWordLocale(code: string, words: Record<string, ProfanityLevel>): Locale {
  return defineLocale({ code, matchWord: word => words[word.toLowerCase()] })
}

/** Creates a locale that yields the given matches for every text. */
function createFixedLocale(code: string, matches: LocaleMatch[]): Locale {
  return { code, matchProfanity: () => matches }
}

const fruit = createWordLocale("x-fruit", { banana: "strong", plum: "mild" })
const tool = createWordLocale("x-tool", { hammer: "moderate", plum: "moderate" })

describe("createDetector", () => {
  test("finds the words of every locale in the order they occur", () => {
    const { findAllProfanity } = createDetector([fruit, tool])
    expect(findAllProfanity("A hammer and a banana")).toEqual([
      { word: "hammer", index: 2, level: "moderate", locale: "x-tool" },
      { word: "banana", index: 15, level: "strong", locale: "x-fruit" },
    ])
  })

  test("returns the first match of any locale", () => {
    const { findProfanity, hasProfanity } = createDetector([fruit, tool])
    expect(findProfanity("A hammer and a banana")?.word).toBe("hammer")
    expect(findProfanity("A banana and a hammer")?.word).toBe("banana")
    expect(findProfanity("An apple")).toBeUndefined()
    expect(hasProfanity("A banana")).toBe(true)
    expect(hasProfanity("An apple")).toBe(false)
  })

  test("stops reading the matches of each locale after the first one when looking for the first match", () => {
    // A locale that throws when asked for a match after its first one.
    const createOnceLocale = (code: string, index: number): Locale => ({
      code,
      *matchProfanity() {
        yield { word: "x", index, level: "mild" }
        throw new Error(`${code} read past its first match`)
      },
    })
    const first = createOnceLocale("x-first", 0)
    const second = createOnceLocale("x-second", 2)
    for (const locales of [
      [first, second],
      [second, first],
    ]) {
      const { findProfanity, hasProfanity } = createDetector(locales)
      expect(hasProfanity("x x")).toBe(true)
      expect(findProfanity("x x")?.locale).toBe("x-first")
    }
  })

  test("keeps its locales when the array passed to it changes", () => {
    const locales = [fruit]
    const { hasProfanity } = createDetector(locales)
    locales.length = 0
    expect(hasProfanity("banana")).toBe(true)
  })

  describe("overlapping matches", () => {
    test("reports a word that several locales match once, with the strongest level", () => {
      expect(createDetector([fruit, tool]).findAllProfanity("plum")).toEqual([
        { word: "plum", index: 0, level: "moderate", locale: "x-tool" },
      ])
    })

    test("does not depend on the order of the locales", () => {
      const first = createFixedLocale("x-first", [{ word: "abc", index: 0, level: "mild" }])
      const second = createFixedLocale("x-second", [{ word: "abc", index: 0, level: "mild" }])
      for (const locales of [
        [first, second],
        [second, first],
        [fruit, tool],
        [tool, fruit],
      ]) {
        const { findAllProfanity } = createDetector(locales)
        expect(findAllProfanity("abc plum").map(({ locale }) => locale)).toEqual(
          locales.includes(first) ? ["x-first"] : ["x-tool"],
        )
      }
    })

    test("keeps the match that starts first, then the longer one", () => {
      const short = createFixedLocale("x-short", [
        { word: "ab", index: 0, level: "strong" },
        { word: "de", index: 3, level: "strong" },
        { word: "gh", index: 6, level: "strong" },
      ])
      const long = createFixedLocale("x-long", [
        { word: "bcd", index: 1, level: "mild" },
        { word: "defg", index: 3, level: "mild" },
      ])
      expect(
        createDetector([short, long])
          .findAllProfanity("abcdefgh")
          .map(({ word }) => word),
      ).toEqual(["ab", "defg"])
    })

    test("censors only the kept matches", () => {
      const left = createFixedLocale("x-left", [{ word: "abc", index: 0, level: "strong" }])
      const right = createFixedLocale("x-right", [{ word: "cde", index: 2, level: "strong" }])
      expect(createDetector([left, right]).censorProfanity("abcdef")).toBe("***def")
    })
  })

  describe("allow", () => {
    test("ignores words of the allowed level and weaker ones", () => {
      const { findAllProfanity } = createDetector([fruit, tool], { allow: "mild" })
      expect(findAllProfanity("banana, hammer, plum").map(({ word }) => word)).toEqual([
        "banana",
        "hammer",
        "plum",
      ])
      expect(createDetector([fruit], { allow: "mild" }).findAllProfanity("banana, plum")).toEqual([
        { word: "banana", index: 0, level: "strong", locale: "x-fruit" },
      ])
    })

    test("ignores allowed words before resolving overlaps, so that they do not hide a stronger word", () => {
      const weak = createFixedLocale("x-weak", [{ word: "abc", index: 0, level: "mild" }])
      const strong = createFixedLocale("x-strong", [{ word: "bcd", index: 1, level: "strong" }])
      for (const locales of [
        [weak, strong],
        [strong, weak],
      ]) {
        expect(
          createDetector(locales, { allow: "moderate" })
            .findAllProfanity("abcd")
            .map(({ word }) => word),
        ).toEqual(["bcd"])
      }
    })

    test("ignores a word that every locale matches at an allowed level", () => {
      const { findAllProfanity } = createDetector([fruit, tool], { allow: "moderate" })
      expect(findAllProfanity("plum")).toEqual([])
    })

    test("detects nothing when the strongest level is allowed", () => {
      const { censorProfanity, findAllProfanity, hasProfanity } = createDetector([fruit, tool], {
        allow: "strong",
      })
      const text = "banana, hammer, plum"
      expect(findAllProfanity(text)).toEqual([])
      expect(hasProfanity(text)).toBe(false)
      const replace = () => {
        throw new Error("No match is replaced.")
      }
      expect(censorProfanity(text, replace)).toBe(text)
    })

    test("throws for an unknown level", () => {
      expect(() => createDetector([fruit], { allow: "severe" as ProfanityLevel })).toThrow(
        'Invalid allow "severe": expected one of mild, moderate, strong.',
      )
    })
  })

  describe("censorProfanity", () => {
    const { censorProfanity } = createDetector([fruit, tool])

    test("replaces each character of every profane word with an asterisk", () => {
      expect(censorProfanity("A hammer, a banana!")).toBe("A ******, a ******!")
    })

    test("replaces words with the result of a replacement function, which receives the match", () => {
      expect(
        censorProfanity("A hammer, a banana!", (word, { level, locale, index }) =>
          level === "strong" ? `[${locale}:${index}]` : word.toUpperCase(),
        ),
      ).toBe("A HAMMER, a [x-fruit:12]!")
    })

    test("replaces the words as found when the replacement function changes the match", () => {
      for (const locales of [[fruit], [fruit, tool]]) {
        const replace: ProfanityReplacer = (_word, match) => {
          match.word = ""
          match.index = 0
          return "*"
        }
        expect(createDetector(locales).censorProfanity("banana and banana", replace)).toBe(
          "* and *",
        )
      }
    })

    test("keeps resolving overlaps by the matches as found when the replacement function changes them", () => {
      const left = createFixedLocale("x-left", [{ word: "abc", index: 0, level: "strong" }])
      const right = createFixedLocale("x-right", [{ word: "cde", index: 2, level: "strong" }])
      const replace: ProfanityReplacer = (_word, match) => {
        match.word = ""
        return "*"
      }
      expect(createDetector([left, right]).censorProfanity("abcdef", replace)).toBe("*def")
    })

    test("returns a text without profanity unchanged", () => {
      expect(censorProfanity("An apple")).toBe("An apple")
      expect(censorProfanity("")).toBe("")
    })
  })

  test("returns functions that can be destructured", () => {
    const { hasProfanity } = createDetector([fruit])
    expect([" banana "].map(hasProfanity)).toEqual([true])
  })

  test("throws without locales", () => {
    expect(() => createDetector([])).toThrow("createDetector needs at least one locale.")
  })
})
