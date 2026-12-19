// Latin letters that look like Cyrillic ones, which writers substitute to evade filters, such as `xyй`.
// The lowercase `b`, `h`, `m`, and `t` look unlike `в`, `н`, `м`, and `т`, so only their capitals are lookalikes, as `H` in `HAX` but not `h` in `hax`.
const latinLookalikes: Readonly<Record<string, string>> = {
  a: "а",
  A: "а",
  B: "в",
  c: "с",
  C: "с",
  e: "е",
  E: "е",
  H: "н",
  k: "к",
  K: "к",
  M: "м",
  o: "о",
  O: "о",
  p: "р",
  P: "р",
  T: "т",
  x: "х",
  X: "х",
  y: "у",
  Y: "у",
}

/**
 * Returns the form of a word that the profanity rules match.
 *
 * Removes invisible format characters such as the soft hyphen, removes acute and grave stress marks from every letter, removes the other diacritics of letters written in Cyrillic except the breve of `й` and the diaeresis of `ё`, replaces Latin lookalike letters with Cyrillic ones, lowercases the word, and composes letters to NFC.
 * Latin letters keep their other diacritics, so that a Latin word such as `xếp` does not turn into `хер`.
 */
export function normalizeWord(word: string): string {
  // Decomposing first lets `ë`, `e` with U+0308, and `ё` all become `ё` after the Latin `e` is replaced.
  // The other diacritics are removed before the Latin lookalikes are replaced, so that they are removed only from letters written in Cyrillic.
  // The word is lowercased after the Latin lookalikes are replaced, because some of them are lookalikes only as capitals.
  return word
    .normalize("NFD")
    .replaceAll(/[\u0300\u0301\p{Cf}]/gu, "")
    .replaceAll(/(\p{Script=Cyrillic})(\p{M}+)/gu, removeCyrillicDiacritics)
    .replaceAll(/[ABCEHKMOPTXYacekopxy]/gu, letter => latinLookalikes[letter] ?? letter)
    .toLowerCase()
    .normalize("NFC")
}

// The combining marks that form `й` and `ё` from their Cyrillic base letters, in either case.
const letterMarks: Readonly<Record<string, string>> = {
  и: "\u0306",
  И: "\u0306",
  е: "\u0308",
  Е: "\u0308",
}

/**
 * Returns a decomposed Cyrillic letter with only the mark that forms `й` or `ё` from it, if present.
 *
 * Removing the other marks recognizes letters of other Cyrillic alphabets, such as `ў`, and text styled with combining marks, such as strikethrough.
 */
function removeCyrillicDiacritics(_match: string, base: string, marks: string): string {
  const letterMark = letterMarks[base]
  return letterMark && marks.includes(letterMark) ? base + letterMark : base
}
