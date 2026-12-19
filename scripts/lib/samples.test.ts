import { describe, expect, test } from "bun:test"

import { findWordMismatches, type FoundWord, parseCase } from "./samples"

describe("parseCase", () => {
  test("takes the words in square brackets as profane, with their positions in the text", () => {
    expect(parseCase("Oh [shit], [fuck]!")).toEqual({
      text: "Oh shit, fuck!",
      profane: ["shit", "fuck"],
      indices: [3, 9],
    })
  })

  test("counts positions in UTF-16 code units", () => {
    expect(parseCase("😀[fuck]![fuck]").indices).toEqual([2, 7])
  })

  test("decodes escaped characters before it finds the positions", () => {
    expect(parseCase(String.raw`[f\u200buck] [shit]`)).toEqual({
      text: "f\u200buck shit",
      profane: ["f\u200buck", "shit"],
      indices: [0, 6],
    })
  })
})

describe("findWordMismatches", () => {
  const cases = [parseCase("[Fuck], [shit]."), parseCase("Clean text.")]

  /** Returns a detector that finds the given words in every text. */
  const createFinder = (found: FoundWord[]) => () => found

  test("passes a case whose marked words are found at their positions", () => {
    const found = [
      { word: "Fuck", index: 0 },
      { word: "shit", index: 6 },
    ]
    expect(findWordMismatches(cases, createFinder(found))).toEqual([])
  })

  test("reports a case with a missing, an extra, or a shifted word", () => {
    for (const found of [
      [{ word: "Fuck", index: 0 }],
      [
        { word: "Fuck", index: 0 },
        { word: "shit", index: 6 },
        { word: "text", index: 11 },
      ],
      [
        { word: "Fuck", index: 0 },
        { word: "shit.", index: 6 },
      ],
      [
        { word: "Fuck", index: 0 },
        { word: "shit", index: 7 },
      ],
    ]) {
      expect(findWordMismatches(cases, createFinder(found))).toEqual([
        { testCase: cases[0]!, found },
      ])
    }
  })

  test("skips cases without profanity", () => {
    expect(findWordMismatches([cases[1]!], createFinder([{ word: "Clean", index: 0 }]))).toEqual([])
  })
})
