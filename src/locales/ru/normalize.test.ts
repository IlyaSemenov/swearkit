import { describe, expect, test } from "bun:test"

import { normalizeWord } from "./normalize"

describe("normalizeWord", () => {
  test("lowercases a word", () => {
    expect(normalizeWord("ЗаЕбАл")).toBe("заебал")
    expect(normalizeWord("ДОЛБОЁБ")).toBe("долбоёб")
    expect(normalizeWord("НАХУЙ")).toBe("нахуй")
  })

  test("removes acute and grave stress marks", () => {
    expect(normalizeWord("заеба́л")).toBe("заебал")
    expect(normalizeWord("бля̀ть")).toBe("блять")
    expect(normalizeWord("е́бать")).toBe("ебать")
  })

  test("keeps the breve of й and the diaeresis of ё", () => {
    expect(normalizeWord("хуи\u0306")).toBe("хуй")
    expect(normalizeWord("зае\u0308бал")).toBe("заёбал")
    expect(normalizeWord("хуй")).not.toBe(normalizeWord("хуи"))
    expect(normalizeWord("заё̶бал")).toBe("заёбал")
  })

  test("removes other diacritics from Cyrillic letters", () => {
    expect(normalizeWord("хўй")).toBe("хуй")
    expect(normalizeWord("сукӑ")).toBe("сука")
    expect(normalizeWord("бля̈дь")).toBe("блядь")
    expect(normalizeWord("х̶у̶й̶")).toBe("хуй")
  })

  test("replaces Latin lookalike letters", () => {
    expect(normalizeWord("ABCEHKMOPTXY")).toBe("авсенкмортху")
    expect(normalizeWord("acekopxy")).toBe("асекорху")
    expect(normalizeWord("xyй")).toBe("хуй")
  })

  test("keeps the lowercase letters whose capitals alone look like Cyrillic ones", () => {
    expect(normalizeWord("bhmt")).toBe("bhmt")
  })

  test("replaces Latin lookalikes with diacritics", () => {
    expect(normalizeWord("ëбать")).toBe("ёбать")
    expect(normalizeWord("e\u0308бать")).toBe("ёбать")
    expect(normalizeWord("éбать")).toBe("ебать")
  })

  test("keeps other diacritics of Latin letters", () => {
    expect(normalizeWord("xếp")).not.toBe("хер")
  })

  test("keeps other Latin letters", () => {
    // Cyrillic `е` and `у` replace their lookalikes.
    expect(normalizeWord("Qwerty")).toBe("qwеrtу")
  })

  test("removes invisible format characters", () => {
    expect(normalizeWord("за\u00adебал")).toBe("заебал")
    expect(normalizeWord("ху\u200dй")).toBe("хуй")
  })
})
