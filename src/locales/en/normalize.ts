// Letters of other scripts and styles that look like Latin letters, which writers substitute to evade filters, such as Cyrillic `с` in `fuсk`.
// Cyrillic letters stand for the Latin letters that they or their capitals look like, such as `в` for `b`, because writers mix the cases of lookalikes.
// Greek letters stand for the Latin letters that they look like in their own case, such as `Ν` for `n` and `ν` for `v`.
// Armenian `ս` and `օ` look like `u` and `o`, and Latin small capitals and the dotless `ı`, which text generators use as a font, stand for their letters.
const lookalikes: Readonly<Record<string, string>> = {
  а: "a",
  А: "a",
  в: "b",
  В: "b",
  с: "c",
  С: "c",
  е: "e",
  Е: "e",
  һ: "h",
  Һ: "h",
  і: "i",
  І: "i",
  ј: "j",
  Ј: "j",
  к: "k",
  К: "k",
  м: "m",
  М: "m",
  н: "h",
  Н: "h",
  о: "o",
  О: "o",
  р: "p",
  Р: "p",
  ѕ: "s",
  Ѕ: "s",
  т: "t",
  Т: "t",
  у: "y",
  У: "y",
  х: "x",
  Х: "x",
  ԁ: "d",
  ԛ: "q",
  ԝ: "w",
  ӏ: "l",
  α: "a",
  Α: "a",
  β: "b",
  Β: "b",
  ε: "e",
  Ε: "e",
  Η: "h",
  ι: "i",
  Ι: "i",
  κ: "k",
  Κ: "k",
  Μ: "m",
  ν: "v",
  Ν: "n",
  ο: "o",
  Ο: "o",
  ρ: "p",
  Ρ: "p",
  τ: "t",
  Τ: "t",
  υ: "u",
  Υ: "y",
  χ: "x",
  Χ: "x",
  ս: "u",
  օ: "o",
  ᴀ: "a",
  ʙ: "b",
  ᴄ: "c",
  ᴅ: "d",
  ᴇ: "e",
  ꜰ: "f",
  ɢ: "g",
  ʜ: "h",
  ɪ: "i",
  ᴊ: "j",
  ᴋ: "k",
  ʟ: "l",
  ᴍ: "m",
  ɴ: "n",
  ᴏ: "o",
  ᴘ: "p",
  ʀ: "r",
  ꜱ: "s",
  ᴛ: "t",
  ᴜ: "u",
  ᴠ: "v",
  ᴡ: "w",
  ʏ: "y",
  ᴢ: "z",
  ı: "i",
}

// Digits and symbols that writers put inside a word for the letters they look like, such as `sh1t` and `a$$hole`.
const leetLetters: Readonly<Record<string, string>> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
  "!": "i",
}

/**
 * Returns the form of an English word that the profanity rules match.
 *
 * Decomposes the word with compatibility mappings, so that fullwidth and mathematical letters such as `𝐟𝐮𝐜𝐤` become plain letters, lowercases it, and removes diacritics, invisible format characters, and the separators between letters spelled out one by one, as in `f.u.c.k`.
 * In a word with a Latin letter, replaces the letters of other scripts that look like Latin ones, so that a Cyrillic word such as `сосок` keeps its letters.
 * Replaces the digits and symbols that stand for letters, such as `1` in `sh1t`.
 */
export function normalizeWord(word: string): string {
  let result = word.normalize("NFKD")
  // Lookalikes are replaced before lowercasing, because the case of a Greek letter tells which Latin letter it looks like.
  if (/\p{Script=Latin}/u.test(result)) {
    result = result.replaceAll(
      /[аАвВсСеЕһҺіІјЈкКмМнНоОрРѕЅтТуУхХԁԛԝӏαΑβΒεΕΗιΙκΚΜνΝοΟρΡτΤυΥχΧսօᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘʀꜱᴛᴜᴠᴡʏᴢı]/gu,
      letter => lookalikes[letter] ?? letter,
    )
  }
  return result
    .toLowerCase()
    .replaceAll(/[\p{M}\p{Cf} ._*-]/gu, "")
    .replaceAll(/[013457@$!]/gu, character => leetLetters[character] ?? character)
}
