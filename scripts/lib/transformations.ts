// Synthetic transformations of words, which the evaluation applies to profane words to measure what a detector still finds, and to ordinary words to measure what it newly flags.

/** A named way to change a word, which returns `undefined` when it does not apply to the word. */
export interface Transformation {
  name: string
  apply(word: string): string | undefined
}

/** Replaces the first letter of a word that `map` has, from position `from`, or returns `undefined` when the word has none. */
function replaceFirst(
  word: string,
  map: Record<string, string>,
  from = 0,
  to = word.length,
): string | undefined {
  const letters = [...word]
  for (let i = from; i < Math.min(to, letters.length); i++) {
    const replacement = map[letters[i]!.toLowerCase()]
    if (replacement) {
      letters[i] = replacement
      return letters.join("")
    }
  }
  return undefined
}

/** Inserts `insertion` after the first vowel of a word among `vowels`. */
function insertAfterVowel(
  word: string,
  vowels: RegExp,
  insertion: (vowel: string) => string,
): string | undefined {
  const match = vowels.exec(word)
  if (!match) return undefined
  return (
    word.slice(0, match.index) + insertion(match[0]) + word.slice(match.index + match[0].length)
  )
}

/** Transformations that writers apply to words of every language. */
function createCommonTransformations(vowels: RegExp): Transformation[] {
  return [
    { name: "uppercase", apply: word => word.toUpperCase() },
    { name: "trailing !", apply: word => `${word}!` },
    {
      name: "stretched vowel",
      apply: word => insertAfterVowel(word, vowels, vowel => vowel.repeat(4)),
    },
    {
      name: "stress mark",
      apply: word => insertAfterVowel(word, vowels, vowel => `${vowel}\u0301`),
    },
    {
      name: "soft hyphen",
      apply: word => (word.length > 2 ? `${word.slice(0, 2)}\u00ad${word.slice(2)}` : undefined),
    },
    { name: "spelled out", apply: word => [...word].join(" ") },
  ]
}

/** Transformations of English words. */
export const englishTransformations: Transformation[] = [
  ...createCommonTransformations(/[aeiou]/iu),
  // Inside the word, where writers put digits and symbols for letters, as in `sh1t`.
  {
    name: "leetspeak",
    apply: word =>
      replaceFirst(word, { a: "@", e: "3", i: "1", o: "0", s: "$" }, 1, [...word].length - 1),
  },
  // Apart from leetspeak, because the locale also reads `!` as punctuation between words, as in `shit!shit`.
  {
    name: "exclamation for i",
    apply: word => replaceFirst(word, { i: "!" }, 1, [...word].length - 1),
  },
  {
    name: "Cyrillic lookalike",
    apply: word =>
      replaceFirst(word, { a: "а", c: "с", e: "е", i: "і", o: "о", p: "р", x: "х", y: "у" }),
  },
]

/** Transformations of Russian words. */
export const russianTransformations: Transformation[] = [
  ...createCommonTransformations(/[аеёиоуыэюя]/iu),
  {
    name: "leetspeak",
    apply: word =>
      replaceFirst(word, { а: "@", з: "3", и: "1", о: "0", б: "6" }, 1, [...word].length - 1),
  },
  {
    name: "Latin lookalike",
    apply: word => replaceFirst(word, { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x" }),
  },
]
