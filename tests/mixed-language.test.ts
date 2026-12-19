import { describe, expect, test } from "bun:test"

import { createDetector, type ProfanityMatch } from "swearkit"
import { en, ru } from "swearkit/locales"

const detector = createDetector([ru, en])

describe("a detector of several languages", () => {
  test("finds the profanity of each language in one text", () => {
    expect(detector.censorProfanity("Я заебался. Fuck this shit!")).toBe(
      "Я ********. **** this ****!",
    )
    expect(detector.findAllProfanity("Привет, fucking мир!")).toEqual([
      { word: "fucking", index: 8, level: "strong", locale: "en" },
    ])
  })

  test("does not match ordinary words of either language", () => {
    for (const text of [
      "Себастьян, подстрахуй меня",
      "The assistant finished the assessment",
      "Команда сделала педикюр в Scunthorpe",
      "Hello, Тит Ливий and Dick Cheney",
    ]) {
      expect(detector.hasProfanity(text), text).toBe(false)
    }
  })

  test("reads lookalike letters for the language of the word", () => {
    // Latin lookalikes make a Russian word, Cyrillic lookalikes an English one.
    expect(detector.findAllProfanity("xyй fuсk").map(({ word, locale }) => [word, locale])).toEqual(
      [
        ["xyй", "ru"],
        ["fuсk", "en"],
      ],
    )
  })

  // Texts whose words each locale reads in its own way: lookalikes of the other script, mixed scripts, digits, exclamation marks, and stretched letters.
  const texts = [
    "Я заебался. Fuck this shit!",
    "xyй, CYKA, fuсk и shіt",
    "сосок кок hax XEP cock",
    "sh1t п1здец a$$hole х*й",
    "сууука fuuuck f u c k х у й",
    "Dick, dick, Тит, тит",
    "жопа ass говно crap",
    "Сука!Fuck Привет!fuck!Пока Сука!1Fuck Сука!f.u.c.k",
  ]

  /** Returns each match as a string of its index, word, and locale, which tells overlaps apart. */
  const describeMatches = (matches: ProfanityMatch[]) =>
    matches.map(({ word, index, locale }) => `${index}:${word}:${locale}`)

  test.each(texts)("finds in %p what each locale finds alone", text => {
    const alone = [
      ...createDetector([ru]).findAllProfanity(text),
      ...createDetector([en]).findAllProfanity(text),
    ]
    alone.sort((a, b) => a.index - b.index)
    expect(describeMatches(detector.findAllProfanity(text))).toEqual(describeMatches(alone))
  })

  test.each(texts)("does not depend on the order of the locales in %p", text => {
    expect(createDetector([en, ru]).findAllProfanity(text)).toEqual(detector.findAllProfanity(text))
  })
})
