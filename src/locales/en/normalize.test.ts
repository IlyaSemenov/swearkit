import { describe, expect, test } from "bun:test"

import { normalizeWord } from "./normalize"

describe("normalizeWord", () => {
  test("lowercases a word", () => {
    expect(normalizeWord("FuCk")).toBe("fuck")
  })

  test("removes diacritics and invisible format characters", () => {
    expect(normalizeWord("fück")).toBe("fuck")
    expect(normalizeWord("shít")).toBe("shit")
    expect(normalizeWord("f\u00aduck")).toBe("fuck")
    expect(normalizeWord("s̶h̶i̶t̶")).toBe("shit")
  })

  test("replaces fullwidth, mathematical, and ligature letters with plain ones", () => {
    expect(normalizeWord("ｆｕｃｋ")).toBe("fuck")
    expect(normalizeWord("𝐟𝐮𝐜𝐤")).toBe("fuck")
    expect(normalizeWord("𝓼𝓱𝓲𝓽")).toBe("shit")
    expect(normalizeWord("ﬀuck")).toBe("ffuck")
  })

  test("replaces lookalike letters of other scripts in a word with a Latin letter", () => {
    expect(normalizeWord("fuсk")).toBe("fuck")
    expect(normalizeWord("ВITCH")).toBe("bitch")
    expect(normalizeWord("shіt")).toBe("shit")
    expect(normalizeWord("shıt")).toBe("shit")
    expect(normalizeWord("fսck")).toBe("fuck")
    expect(normalizeWord("ꜰᴜᴄᴋ")).toBe("fuck")
  })

  test("tells Greek lookalikes apart by their case", () => {
    expect(normalizeWord("CUΝT")).toBe("cunt")
    expect(normalizeWord("νag")).toBe("vag")
  })

  test("keeps the letters of a word without Latin letters", () => {
    expect(normalizeWord("сосок")).toBe("сосок")
    expect(normalizeWord("кот")).toBe("кот")
  })

  test("replaces digits and symbols that stand for letters", () => {
    expect(normalizeWord("sh1t")).toBe("shit")
    expect(normalizeWord("a$$hole")).toBe("asshole")
    expect(normalizeWord("@ss")).toBe("ass")
    expect(normalizeWord("b!tch")).toBe("bitch")
    expect(normalizeWord("c0ck")).toBe("cock")
    expect(normalizeWord("wh0r3")).toBe("whore")
  })

  test("removes the separators of letters spelled out one by one", () => {
    expect(normalizeWord("f u c k")).toBe("fuck")
    expect(normalizeWord("S.H.I.T")).toBe("shit")
    expect(normalizeWord("c-u-n-t")).toBe("cunt")
    expect(normalizeWord("b_i_t_c_h")).toBe("bitch")
  })
})
