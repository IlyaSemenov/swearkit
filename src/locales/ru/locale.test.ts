import { describe, expect, test } from "bun:test"

import { createDetector } from "../../detector"

import { ru } from "./locale"

const { censorProfanity, findAllProfanity, findProfanity, hasProfanity } = createDetector([ru])

describe("findProfanity", () => {
  test("returns the first profane word with its position", () => {
    expect(findProfanity("Начальство заебало отчётами")).toMatchObject({
      word: "заебало",
      index: 11,
    })
  })

  test("returns undefined for a text without profanity", () => {
    for (const text of [
      "Система требует обновления",
      "Съёмка на подъезде после приезда",
      "Отдых на озере в Хужире",
      "Ни сучковатых веток, ни бляшек",
    ]) {
      expect(findProfanity(text), text).toBeUndefined()
    }
  })

  test("returns the word as written, with its case and stress marks", () => {
    for (const word of [
      "СУКА",
      "ДОЛБОЁБ",
      "пидора́с",
      "МУДА́К",
      "ЗАЕ\u0308БА́Л",
      "хуи\u0306",
      "бля̀ть",
    ]) {
      expect(findProfanity(`Вот ${word}!`)?.word).toBe(word)
    }
  })

  test("returns the earliest word regardless of the order of the rules", () => {
    expect(findProfanity("сука, блять")?.word).toBe("сука")
    expect(findProfanity("хуй, блять")?.word).toBe("хуй")
    expect(findProfanity("Сначала заебал, потом пиздец")?.word).toBe("заебал")
    expect(findProfanity("🙂 Обычный текст\nСУКА, потом блять")?.word).toBe("СУКА")
    expect(findProfanity("Жопа, потом блять")?.word).toBe("Жопа")
  })

  test("recognizes Latin lookalike letters anywhere in a word", () => {
    for (const word of [
      "xyй",
      "XYЙ",
      "cyka",
      "CYKA",
      "cучka",
      "Myдak",
      "пидopac",
      "дepьмo",
      "гoBHo",
      "бляTь",
      "залyпa",
      "дoлбoëб",
      "пeздец",
      "Haxyй",
      "Bыeбaл",
      "eбaть",
      "e\u0308бaть",
      "éбать",
      "cyкaм",
    ]) {
      expect(findProfanity(`Вот ${word}!`)?.word).toBe(word)
    }
  })

  test("recognizes stretched letters", () => {
    for (const word of ["сууука", "бляяять", "хуууй", "ПИЗДЕЕЕЦ", "заееебал", "жооопа"]) {
      expect(findProfanity(`Вот ${word}!`)?.word).toBe(word)
    }
    for (const text of ["длинношеее", "змееед", "ООО «Ромашка»", "Ааа, понятно"]) {
      expect(findProfanity(text), text).toBeUndefined()
    }
  })

  test("recognizes letters of other Cyrillic alphabets and text styled with combining marks", () => {
    for (const word of ["хўй", "сукӑ", "х̶у̶й̶", "с̲у̲к̲а̲"]) {
      expect(findProfanity(`Вот ${word}!`)?.word).toBe(word)
    }
  })

  test("does not match ordinary Latin words and ordinary words with lookalikes", () => {
    for (const text of [
      "copy",
      "COPY",
      "system",
      "team",
      "home",
      "scope",
      "type",
      "café",
      "cafe\u0301",
      "cтpaxyй",
      "тpeбyeт",
      "cyкнo",
      "cyчкoвaтый",
      "кoмaндa",
      "мyдpocть",
      "бляxa",
      "sắp xếp",
      "hax",
    ]) {
      expect(findProfanity(text), text).toBeUndefined()
    }
  })

  test("matches Latin words that lookalikes turn into profane words", () => {
    for (const word of ["HAX", "XEP"]) {
      expect(findProfanity(word)?.word).toBe(word)
    }
  })

  describe("word boundaries", () => {
    const words = ["блять", "хуй", "пиздец", "ебать", "сука"]

    test("finds a word between separators", () => {
      for (const word of words) {
        for (const separator of [" ", ".", "-", "_", "🙂", "1"]) {
          expect(findProfanity(`Текст${separator}${word}${separator}текст`)?.word).toBe(word)
        }
      }
    })

    test("does not match a word inside a longer word", () => {
      for (const word of words) {
        for (const letter of ["q", "f", "α", "字"]) {
          expect(findProfanity(`${letter}${word}`)).toBeUndefined()
          expect(findProfanity(`${word}${letter}`)).toBeUndefined()
        }
      }
      expect(findProfanity("qcyka cykaf xyйq")).toBeUndefined()
    })

    test("keeps a word whole across invisible format characters", () => {
      expect(findProfanity("Опять за\u00adебал")).toMatchObject({ word: "за\u00adебал", index: 6 })
      expect(findProfanity("ху\u200dй")?.word).toBe("ху\u200dй")
      expect(findProfanity("стра\u00adхуй")).toBeUndefined()
      expect(findProfanity("стра\u00ad\u0336хуй")).toBeUndefined()
    })

    test("separates words at the zero-width space", () => {
      expect(findProfanity("ты\u200bсука")).toMatchObject({ word: "сука", index: 3 })
      expect(findProfanity("ху\u200bй")).toBeUndefined()
    })
  })

  test("returns undefined for a text without words", () => {
    for (const text of ["", " \n\t", "123!?🙂", "\u0301", "\u00ad"]) {
      expect(findProfanity(text)).toBeUndefined()
    }
  })

  test("does not depend on previous calls", () => {
    for (let i = 0; i < 3; i++) {
      expect(findProfanity("сука")?.word).toBe("сука")
      expect(findProfanity("обычный текст")).toBeUndefined()
    }
  })
})

describe("levels", () => {
  test("tells mat apart from weaker profanity", () => {
    expect(
      findAllProfanity("Жопа, говно и пиздец").map(({ word, level }) => [word, level]),
    ).toEqual([
      ["Жопа", "mild"],
      ["говно", "moderate"],
      ["пиздец", "strong"],
    ])
  })

  test("ignores words of the allowed level and weaker ones", () => {
    const { censorProfanity } = createDetector([ru], { allow: "moderate" })
    expect(censorProfanity("Жопа, говно и пиздец")).toBe("Жопа, говно и ******")
  })
})

describe("findAllProfanity", () => {
  test("returns every profane word in order", () => {
    expect(findAllProfanity("сука, опять заебал, блять")).toEqual([
      { word: "сука", index: 0, level: "moderate", locale: "ru" },
      { word: "заебал", index: 12, level: "strong", locale: "ru" },
      { word: "блять", index: 20, level: "strong", locale: "ru" },
    ])
  })

  test("counts the position in UTF-16 code units", () => {
    expect(findAllProfanity("🙂хуй и за\u00adебал")).toMatchObject([
      { word: "хуй", index: 2 },
      { word: "за\u00adебал", index: 8 },
    ])
  })

  test("returns repeated words separately", () => {
    expect(findAllProfanity("бля бля")).toMatchObject([
      { word: "бля", index: 0 },
      { word: "бля", index: 4 },
    ])
  })

  test("returns an empty array for a text without profanity", () => {
    expect(findAllProfanity("Система требует обновления")).toEqual([])
  })
})

describe("hasProfanity", () => {
  test("tells whether a text has a profane word", () => {
    expect(hasProfanity("Опять заебал отчётами")).toBe(true)
    expect(hasProfanity("Система требует обновления")).toBe(false)
    expect(hasProfanity("")).toBe(false)
  })
})

describe("censorProfanity", () => {
  test("replaces each letter of every profane word with an asterisk", () => {
    expect(censorProfanity("Сука, опять заебал!")).toBe("****, опять ******!")
  })

  test("masks a word by its letters, without its combining marks and format characters", () => {
    expect(censorProfanity("заеба́л хуи\u0306 за\u00adебал")).toBe("****** *** ******")
    expect(censorProfanity("х̶у̶й̶ за\u00ad\u0336ебал")).toBe("*** ******")
    expect(censorProfanity("🙂хуй и ❤\ufe0fсука")).toBe("🙂*** и ❤\ufe0f****")
  })

  test("replaces words with the result of a replacement function", () => {
    expect(censorProfanity("Сука, опять заебал!", word => `[${word.length}]`)).toBe(
      "[4], опять [6]!",
    )
  })

  test("returns a text without profanity unchanged", () => {
    expect(censorProfanity("Система требует обновления")).toBe("Система требует обновления")
    expect(censorProfanity("")).toBe("")
  })
})
