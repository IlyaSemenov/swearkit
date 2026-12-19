import { describe, expect, spyOn, test } from "bun:test"

import { createDetector } from "../../detector"

import { en } from "./locale"

const { censorProfanity, findAllProfanity, findProfanity, hasProfanity } = createDetector([en])

describe("en", () => {
  test("finds profane words with their positions and levels", () => {
    expect(findAllProfanity("Holy shit, this fucking crap!")).toEqual([
      { word: "shit", index: 5, level: "moderate", locale: "en" },
      { word: "fucking", index: 16, level: "strong", locale: "en" },
      { word: "crap", index: 24, level: "mild", locale: "en" },
    ])
  })

  test("does not match ordinary words that contain the letters of profanity", () => {
    for (const text of [
      "The assistant finished the assessment",
      "A classic assignment in Scunthorpe",
      "A cocktail on the peacock terrace",
      "Arsenal hired a therapist",
      "Cumulative document analysis",
      "Shiitake and grape salad",
      "Pussycat in the cockpit",
      "Japanese engineer Yoshitaka Matsushita",
    ]) {
      expect(findProfanity(text), text).toBeUndefined()
    }
  })

  test("returns the word as written", () => {
    for (const word of [
      "FUCK",
      "Shit",
      "a$$hole",
      "sh1t",
      "fück",
      "𝐟𝐮𝐜𝐤",
      "fuсk",
      "fuuuuck",
      "f u c k",
    ]) {
      expect(findProfanity(`Oh ${word}!`)?.word).toBe(word)
    }
  })

  describe("word boundaries", () => {
    test("separates words at whitespace, punctuation, underscores, hyphens, and apostrophes", () => {
      expect(
        findAllProfanity("fuck-up mother-fucker bull_shit shit's").map(({ word }) => word),
      ).toEqual(["fuck", "fucker", "shit", "shit"])
      expect(findProfanity("abso-fucking-lutely")?.word).toBe("fucking")
    })

    test("keeps digits and symbols for letters between letters in a word", () => {
      expect(findAllProfanity("sh1t b!tch a$$hole c0cksucker").map(({ word }) => word)).toEqual([
        "sh1t",
        "b!tch",
        "a$$hole",
        "c0cksucker",
      ])
    })

    test("keeps `@` and `$` at the start of a word and `$` at its end", () => {
      expect(findAllProfanity("@ss a$$ $hit").map(({ word }) => word)).toEqual([
        "@ss",
        "a$$",
        "$hit",
      ])
      expect(findProfanity("Ask @dickhead")?.word).toBe("@dickhead")
    })

    test("does not read digits at the edges of a word", () => {
      for (const text of ["Samsung Galaxy A55", "a55", "5hit", "Win10", "$$3x"]) {
        expect(findProfanity(text), text).toBeUndefined()
      }
    })

    test("separates words at a keycap emoji", () => {
      for (const [text, words] of [
        ["shit1\uFE0F\u20E3", ["shit"]],
        ["fuck1\uFE0F\u20E3hi", ["fuck"]],
        ["1\uFE0F\u20E3shit", ["shit"]],
        ["shit1\uFE0F\u20E3fuck", ["shit", "fuck"]],
        ["shit1\u20E3fuck", ["shit", "fuck"]],
      ] as const) {
        expect(
          findAllProfanity(text).map(({ word }) => word),
          text,
        ).toEqual([...words])
      }
      expect(censorProfanity("fuck1\uFE0F\u20E3hi")).toBe("****1\uFE0F\u20E3hi")
      expect(
        findAllProfanity("shit1\uFE0F\u20E3f u c k").map(({ word, index }) => [word, index]),
      ).toEqual([
        ["shit", 0],
        ["f u c k", 7],
      ])
      expect(censorProfanity("1\uFE0F\u20E3f u c k")).toBe("1\uFE0F\u20E3*******")
    })

    test("finds the parts of a word between exclamation marks", () => {
      expect(findAllProfanity("shit!shit")).toEqual([
        { word: "shit", index: 0, level: "moderate", locale: "en" },
        { word: "shit", index: 5, level: "moderate", locale: "en" },
      ])
      expect(
        findAllProfanity("Shit!What shit!Привет sh1t!sh1t you!b!tch shit!a$$hole").map(
          ({ word, index }) => [word, index],
        ),
      ).toEqual([
        ["Shit", 0],
        ["shit", 10],
        ["sh1t", 22],
        ["sh1t", 27],
        ["b!tch", 36],
        ["shit", 42],
        ["a$$hole", 47],
      ])
      expect(findProfanity("you!b!tch!ng!again")).toEqual({
        word: "b!tch!ng",
        index: 4,
        level: "moderate",
        locale: "en",
      })
      expect(findProfanity("x!5hit")).toBeUndefined()
    })

    test("does not join a profane part with its neighbors at exclamation marks", () => {
      expect(
        findAllProfanity("Привет!Fuck!Пока fuck!you fuck!ng sh!t!fuck").map(({ word, index }) => [
          word,
          index,
        ]),
      ).toEqual([
        ["Fuck", 7],
        ["fuck", 17],
        ["fuck", 26],
        ["sh!t", 34],
        ["fuck", 39],
      ])
    })

    test("keeps a digit at the edge of a part between exclamation marks out of a word", () => {
      expect(
        findAllProfanity("Hi!1shit Hey!Fuck1!Bye Hi!1b!tch sh!t1!Bye").map(({ word, index }) => [
          word,
          index,
        ]),
      ).toEqual([
        ["shit", 4],
        ["Fuck", 13],
        ["b!tch", 27],
        ["sh!t", 33],
      ])
    })

    test("starts a spelled-out word after a digit or symbol", () => {
      expect(
        findAllProfanity("Hi!s.h.i.t, Hello!f u c k, a$$!s h i t").map(({ word, index }) => [
          word,
          index,
        ]),
      ).toEqual([
        ["s.h.i.t", 3],
        ["f u c k", 18],
        ["a$$", 27],
        ["s h i t", 31],
      ])
    })

    test("keeps the first letter of a spelled-out compound after punctuation", () => {
      expect(
        findAllProfanity("Hi!m.o.t.h.e.r.f.u.c.k.e.r, Hey!m i n d f u c k").map(
          ({ word, index }) => [word, index],
        ),
      ).toEqual([
        ["m.o.t.h.e.r.f.u.c.k.e.r", 3],
        ["m i n d f u c k", 32],
      ])
    })

    test("preserves a preceding match before a spelled-out word", () => {
      expect(
        findAllProfanity("sh1t f u c k sh!t a s s").map(({ word, index }) => [word, index]),
      ).toEqual([
        ["sh1t", 0],
        ["f u c k", 5],
        ["sh!t", 13],
        ["a s s", 18],
      ])
    })

    test("starts a spelled-out word with a letter that no match of the preceding word reaches", () => {
      // `sh` belongs to `d!ck!sh`, so it does not form `sh!t` with the letter after it.
      expect(
        findAllProfanity("d!ck!sh!t.w.a.t, d!ck!sh!t i t s, d!ck!sh1s.h.i.t").map(
          ({ word, index }) => [word, index],
        ),
      ).toEqual([
        ["d!ck!sh", 0],
        ["t.w.a.t", 8],
        ["d!ck!sh", 17],
        ["t i t s", 25],
        ["d!ck!sh", 34],
        ["s.h.i.t", 42],
      ])
    })

    test("finds spelled-out words immediately after `@` or `$`", () => {
      expect(
        findAllProfanity("@s.h.i.t, $f.u.c.k, @a b c").map(({ word, index }) => [word, index]),
      ).toEqual([
        ["s.h.i.t", 1],
        ["f.u.c.k", 11],
      ])
    })

    test("does not split a word at the digits and symbols that it reads as letters", () => {
      for (const text of ["Phuk3t", "Slut$k", "shuttl3cock"]) {
        expect(findProfanity(text), text).toBeUndefined()
      }
    })

    test("keeps a word whole across invisible format characters, including the zero-width space", () => {
      expect(findProfanity("f\u200buck")?.word).toBe("f\u200buck")
      expect(findProfanity("sh\u00adit")?.word).toBe("sh\u00adit")
      expect(findProfanity("class\u200bic")).toBeUndefined()
    })

    test("does not take punctuation after a word for a letter", () => {
      expect(findProfanity("Oh, shit!")?.word).toBe("shit")
      expect(findProfanity("Hi!there")).toBeUndefined()
    })
  })

  describe("letters spelled out one by one", () => {
    test("joins at least three single letters with the same separator", () => {
      expect(
        findAllProfanity("f u c k you, s.h.i.t, c-u-n-t, b_i_t_c_h").map(({ word }) => word),
      ).toEqual(["f u c k", "s.h.i.t", "c-u-n-t", "b_i_t_c_h"])
    })

    test("leaves out the words `a` and `I` at the edges when the rest matches", () => {
      for (const [text, word, index] of [
        ["I f u c k you", "f u c k", 2],
        ["f u c k a duck", "f u c k", 0],
        ["I s h i t myself", "s h i t", 2],
        ["s h i t a lot", "s h i t", 0],
        ["a s s", "a s s", 0],
        ["𝐈 𝐬 𝐡 𝐢 𝐭", "𝐬 𝐡 𝐢 𝐭", 3],
        ["𝐬 𝐡 𝐢 𝐭 𝐚", "𝐬 𝐡 𝐢 𝐭", 0],
      ] as const) {
        const match = findProfanity(text)
        expect([match?.word, match?.index], text).toEqual([word, index])
      }
    })

    test("does not join letters of longer words or with different separators", () => {
      for (const text of ["f u ck", "f.u c.k", "a s sign", "I owe U S A", "Is it a b c"]) {
        expect(findProfanity(text), text).toBeUndefined()
      }
    })
  })

  test("recognizes stretched letters", () => {
    for (const word of ["fuuuuck", "fuckkkk", "shiiiit", "assss", "biiiitch", "daaaamn"]) {
      expect(findProfanity(word)?.word, word).toBe(word)
    }
  })

  test("recognizes lookalike letters of other scripts only in a word with a Latin letter", () => {
    expect(findProfanity("fuсk shіt")?.word).toBe("fuсk")
    expect(findProfanity("сосок кок")).toBeUndefined()
  })

  test("does not match a capitalized name that is also a profane word", () => {
    expect(findProfanity("Philip K. Dick wrote it")).toBeUndefined()
    expect(findProfanity("Moby-Dick")).toBeUndefined()
    expect(findProfanity("Alan Cumming")).toBeUndefined()
    expect(findProfanity("Ask @Dick")).toBeUndefined()
    expect(findProfanity("D\u0301ick D\u200Dick")).toBeUndefined()
    expect(findProfanity("Ask @dick")?.word).toBe("@dick")
    expect(findProfanity("What a dick")?.word).toBe("dick")
    expect(findProfanity("DICK")?.word).toBe("DICK")
  })

  test("takes linear time on long runs of characters that can start or continue a word", () => {
    // The time of a four times longer text grows about four times for linear time, and about sixteen times for quadratic time.
    const measure = (text: string) => {
      const times = [0, 1].map(() => {
        const start = performance.now()
        findAllProfanity(text)
        return performance.now() - start
      })
      return Math.min(...times)
    }
    for (const compose of [
      (n: number) => "@".repeat(n),
      (n: number) => `${"f".repeat(n)}x`,
      (n: number) => `a${"$".repeat(n)}b`,
      (n: number) => "f ".repeat(n / 2),
    ]) {
      // Texts shorter than about 200,000 characters take a faster path of the regular expression engine of Bun, which would hide the growth.
      const ratio = measure(compose(1_024_000)) / Math.max(measure(compose(256_000)), 0.1)
      expect(ratio, compose(8)).toBeLessThan(10)
    }
  })

  test("stops normalizing words after the first match in a long chain", () => {
    // The number of normalized words does not depend on the length of the chain.
    const normalize = spyOn(String.prototype, "normalize")
    try {
      for (const end of ["z", "s h i t", "sh1t f u c k"]) {
        normalize.mockClear()
        expect(hasProfanity(`fuck!${"shit!".repeat(1000)}${end}`)).toBe(true)
        expect(normalize.mock.calls.length, end).toBeLessThan(20)
      }
    } finally {
      normalize.mockRestore()
    }
  })

  test("censors profane words", () => {
    expect(censorProfanity("What the fuck, you a$$hole")).toBe("What the ****, you *******")
    expect(hasProfanity("Have a nice day")).toBe(false)
  })
})
