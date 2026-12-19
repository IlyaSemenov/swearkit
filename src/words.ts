// A word starts with a letter, which letters and combining marks follow, so that a mark after an emoji, such as the variation selector of `❤️`, stays out of the next word.
// Unicode does not break a word at invisible format characters, such as the soft hyphen, the zero-width joiner, and the byte order mark, so they join its letters and the combining marks after them, such as those of strikethrough text.
// The zero-width space, the one format character that marks a word break, separates words.
// Every other character, including digits, underscores, punctuation, and emoji, separates words.
/** Matches the words of a text that consist of letters, as locales check them by default. */
export const letterWordPattern = /\p{L}[\p{L}\p{M}]*(?:(?:(?!\u200b)\p{Cf})+[\p{L}\p{M}]+)*/gu

/**
 * Returns what `match` returns for a normalized word, or, when it returns `undefined`, for the first spelling of the word with stretched letters shortened that it matches.
 *
 * Writers stretch a word for emphasis, as in `fuuuck` and `сууука`, so a locale reads it as the word it stretches.
 */
export function matchStretchedWord<T>(
  word: string,
  match: (word: string) => T | undefined,
): T | undefined {
  const result = match(word)
  if (result !== undefined) return result
  for (const spelling of shortenRepeatedLetters(word)) {
    const spellingResult = match(spelling)
    if (spellingResult !== undefined) return spellingResult
  }
  return undefined
}

/**
 * Returns a word with each run of three or more same letters shortened, once to one letter and once to two, or an empty array when the word has no such run.
 *
 * Ordinary words rarely repeat a letter three times, while a run of two letters stays, so that `assess` does not turn into `asses`.
 * Only the first four runs give two spellings each, which bounds the number of spellings; the others are shortened to one letter.
 */
export function shortenRepeatedLetters(word: string): string[] {
  const parts = word.split(/((\p{L})\2{2,})/u)
  if (parts.length === 1) return []
  let spellings = [""]
  let runs = 0
  // `split` with capture groups returns the text between runs, the run, and its letter, in turns.
  for (let i = 0; i < parts.length; i += 3) {
    const between = parts[i]!
    const letter = parts[i + 2]
    spellings = spellings.map(spelling => spelling + between)
    if (letter === undefined) continue
    runs++
    spellings =
      runs <= 4
        ? spellings.flatMap(spelling => [spelling + letter, spelling + letter + letter])
        : spellings.map(spelling => spelling + letter)
  }
  return spellings
}

/** Replaces each character of a word with `*`, dropping combining marks and format characters, so that the mask has as many characters as a reader sees. */
export function maskWord(word: string): string {
  return word.replaceAll(/[\p{M}\p{Cf}]/gu, "").replaceAll(/./gsu, "*")
}
