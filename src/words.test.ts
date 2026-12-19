import { describe, expect, test } from "bun:test"

import { letterWordPattern, maskWord, shortenRepeatedLetters } from "./words"

/** Returns the words that `letterWordPattern` finds in a text with their positions. */
function findWords(text: string): [string, number][] {
  return [...text.matchAll(letterWordPattern)].map(({ 0: word, index }) => [word, index])
}

describe("letterWordPattern", () => {
  test("matches runs of letters with their positions in UTF-16 code units", () => {
    expect(findWords("🙂Сука, fuck!")).toEqual([
      ["Сука", 2],
      ["fuck", 8],
    ])
  })

  test("separates words at whitespace, punctuation, digits, underscores, and emoji", () => {
    for (const separator of [" ", "\n", "\t", ".", ",", "!", "?", "-", "'", "_", "🙂", "1", "９"]) {
      expect(findWords(`один${separator}два`).map(([word]) => word)).toEqual(["один", "два"])
    }
  })

  test("keeps combining marks in a word", () => {
    expect(findWords("су́ка х̶у̶й̶")).toEqual([
      ["су́ка", 0],
      ["х̶у̶й̶", 6],
    ])
  })

  test("starts a word after an emoji with a variation selector or a keycap mark", () => {
    expect(findWords("❤\ufe0fсука")).toEqual([["сука", 2]])
    expect(findWords("1\ufe0f\u20e3бля")).toEqual([["бля", 3]])
  })

  test("keeps a word whole across invisible format characters", () => {
    for (const joiner of ["\u00ad", "\u200c", "\u200d", "\u2060", "\ufeff", "\u200e"]) {
      expect(findWords(`стра${joiner}хуй`)).toEqual([[`стра${joiner}хуй`, 0]])
    }
  })

  test("keeps the combining marks after a joiner in the word", () => {
    expect(findWords("за\u00ad\u0336ебал")).toEqual([["за\u00ad\u0336ебал", 0]])
  })

  test("separates words at the zero-width space", () => {
    expect(findWords("ты\u200bсука")).toEqual([
      ["ты", 0],
      ["сука", 3],
    ])
  })

  test("does not include format characters at the edges of a word", () => {
    expect(findWords("\u200bхуй\u00ad")).toEqual([["хуй", 1]])
  })

  test("finds no words in a text without letters", () => {
    for (const text of ["", " \n\t", "123!?🙂", "\u0301", "\u00ad"]) {
      expect(findWords(text)).toEqual([])
    }
  })
})

describe("shortenRepeatedLetters", () => {
  test("shortens a run of three or more letters to one and to two letters", () => {
    expect(shortenRepeatedLetters("fuuuck")).toEqual(["fuck", "fuuck"])
    expect(shortenRepeatedLetters("сууууука")).toEqual(["сука", "суука"])
  })

  test("combines the spellings of several runs", () => {
    expect(shortenRepeatedLetters("shiiiittt")).toEqual(["shit", "shitt", "shiit", "shiitt"])
  })

  test("keeps runs of two letters", () => {
    expect(shortenRepeatedLetters("asssess")).toEqual(["asess", "assess"])
  })

  test("returns no spellings for a word without a run of three letters", () => {
    expect(shortenRepeatedLetters("assess")).toEqual([])
    expect(shortenRepeatedLetters("")).toEqual([])
  })

  test("gives two spellings to the first four runs only", () => {
    const spellings = shortenRepeatedLetters("aaabbbcccdddeee")
    expect(spellings).toHaveLength(16)
    expect(spellings[0]).toBe("abcde")
    expect(spellings.at(-1)).toBe("aabbccdde")
  })
})

describe("maskWord", () => {
  test("replaces each character with an asterisk", () => {
    expect(maskWord("Сука")).toBe("****")
    expect(maskWord("sh1t")).toBe("****")
  })

  test("counts characters outside the Basic Multilingual Plane once", () => {
    expect(maskWord("𝐟𝐮𝐜𝐤")).toBe("****")
  })

  test("drops combining marks and format characters", () => {
    expect(maskWord("заеба́л")).toBe("******")
    expect(maskWord("х̶у̶й̶")).toBe("***")
    expect(maskWord("за\u00adебал")).toBe("******")
  })
})
