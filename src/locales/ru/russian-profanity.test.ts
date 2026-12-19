// Compares the Russian locale with the published russian-profanity, whose rules it ports, on generated texts; contributing/locales/ru.md lists the intentional differences.

import { describe, expect, test } from "bun:test"

import * as russianProfanity from "russian-profanity"

import { createDetector } from "../../detector"
import { shortenRepeatedLetters } from "../../words"

import { ru } from "./locale"
import { normalizeWord } from "./normalize"

const { findAllProfanity } = createDetector([ru])

// Profane forms, ordinary words with the same letters, and words of other scripts from the rule tests, without the differences that contributing/locales/ru.md lists.
const vocabulary = [
  ..."бля блядь выблядок бляха рубля хуй нахуй хули нах хулиган находка страхуй подстрахуй пиздец спизжу поезд подъезд ебать заебал съебал отъебись невъебенный уёбок себя требует веб ЕБРР ёпта долбоёб долбить пидор скипидар педик педикюр мудак мудацкий мудрость залупа скорлупа сука сукно сук сучка сучок манда мандарин команда хер херес Захер дерьмо говно говёный говорить говеть жопа шлюха шлюз шалава гандон гондола".split(
    " ",
  ),
  ..."hax HAX XEP copy team cyka xyй Myдak fuck shit café sắp xếp Qwerty".split(" "),
]
const separators = [" ", ", ", ". ", "-", "_", "1", "🙂", "\n", "\u200b", "!"]

/** Returns a pseudo-random number generator of numbers in [0, 1) seeded with `seed`, mulberry32. */
function createRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/** Returns a word spelled the way writers vary it: in another case, with a Latin lookalike, a stress mark, a soft hyphen, or a stretched letter. */
function varyWord(word: string, random: () => number): string {
  const position = Math.floor(random() * word.length)
  const variant = Math.floor(random() * 7)
  const letters = [...word]
  if (variant === 0) return word.toUpperCase()
  if (variant === 1) return word[0]!.toUpperCase() + word.slice(1)
  if (variant === 2)
    letters[position] =
      ({ а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x" } as Record<string, string>)[
        letters[position]!
      ] ?? letters[position]!
  if (variant === 3) letters[position] += "\u0301"
  if (variant === 4) letters[position] += "\u00ad"
  if (variant === 5) letters[position] = letters[position]!.repeat(3)
  return letters.join("")
}

/** Checks whether a word has a letter repeated three times or more after normalization, which only the Russian locale reads. */
function isStretched(word: string): boolean {
  return shortenRepeatedLetters(normalizeWord(word)).length > 0
}

describe("the Russian locale compared with russian-profanity", () => {
  const seed = 20261219
  const random = createRandom(seed)
  const texts = Array.from({ length: 5000 }, () =>
    Array.from({ length: 1 + Math.floor(random() * 5) }, () =>
      varyWord(vocabulary[Math.floor(random() * vocabulary.length)]!, random),
    ).join(separators[Math.floor(random() * separators.length)]!),
  )

  test(`finds the same words in generated texts, except stretched ones (seed ${seed})`, () => {
    let stretched = 0
    for (const text of texts) {
      const expected = russianProfanity.findAllProfanity(text)
      const actual = findAllProfanity(text).map(({ word, index }) => ({ word, index }))
      const extra = actual.filter(
        match => !expected.some(other => other.index === match.index && other.word === match.word),
      )
      expect(
        extra.every(match => isStretched(match.word)),
        JSON.stringify(text),
      ).toBe(true)
      stretched += extra.length
      expect(
        actual.filter(match => !extra.includes(match)),
        JSON.stringify(text),
      ).toEqual(expected)
    }
    // The generated texts exercise the difference.
    expect(stretched).toBeGreaterThan(0)
  })

  test("censors generated texts without stretched words the same way", () => {
    const { censorProfanity } = createDetector([ru])
    for (const text of texts.filter(
      text => !findAllProfanity(text).some(match => isStretched(match.word)),
    )) {
      expect(censorProfanity(text), JSON.stringify(text)).toBe(
        russianProfanity.censorProfanity(text),
      )
    }
  })
})
