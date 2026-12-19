# swearkit

Detect and censor profanity in text, with the word forms, compounds, and obfuscated spellings of each language, and without flagging ordinary words that only contain the same letters.

```ts
import { createDetector } from "swearkit"
import { en, ru } from "swearkit/locales"

const { hasProfanity, findProfanity, censorProfanity } = createDetector([en, ru])

censorProfanity("Я заебался. Fuck this shit!") // "Я ********. **** this ****!"
hasProfanity("The assistant finished the assessment") // false
hasProfanity("Себастьян, подстрахуй меня") // false
findProfanity("That was unfuuuckingbelievable") // { word: "unfuuuckingbelievable", index: 9, level: "strong", locale: "en" }
```

swearkit matches whole words, so ordinary words and names that contain the same letters stay clean, such as `Scunthorpe`, `assistant`, `Dick Cheney`, `Себастьян`, and `педикюр`.
It also reads the spellings that writers use to evade filters, such as stretched letters and lookalike letters of another script.

Each match includes the word as written, its position in the text, its language, and its level, `mild`, `moderate`, or `strong`, so an application can allow `crap` and `жопа` but censor `fuck` and `пизда`.

swearkit is synchronous, works offline in browsers and on servers, and has no dependencies.
Each language is a separate module, and a bundle contains only the [languages](#create-a-detector) it imports; you can [add your own](#add-a-language).

Кратко на русском: [README.ru.md](README.ru.md).

## Install

```sh
npm install swearkit
```

swearkit runs on Node.js 24 or newer, Bun 1.4 or newer, and in browsers.
The package is published as ESM only.

The type definitions require TypeScript 6.0 or newer.

## Usage

Pass plain text to the detector functions.
Extract the text of HTML or a formatted document yourself: swearkit does not parse markup.

### Create a detector

Create a detector with the locales your users need and export its functions from a shared module:

```ts
// profanity.ts
import { createDetector } from "swearkit"
import { en, ru } from "swearkit/locales"

export const { hasProfanity, findProfanity, findAllProfanity, censorProfanity } = createDetector([
  en,
  ru,
])
```

`swearkit/locales` exports the built-in locales, each with the size it adds to a bundle, gzipped:

- `en`: English, about 2.8 KiB;
- `ru`: Russian, about 1 KiB.

The detector itself takes about 0.9 KiB, and a tree-shaking bundler includes only the locales you import.

Every locale checks every word, so a detector finds the profanity of each of its languages in text that mixes them.
The order of the locales does not change any result.

### Check text before publishing

`hasProfanity` tells whether a text has a profane word:

```ts
if (hasProfanity(comment)) {
  // Ask the author to rephrase, or send the comment to moderation.
}
```

### Find profane words

`findProfanity` returns the first profane word of a text, or `undefined` when there is none, and `findAllProfanity` returns all of them in the order they occur:

```ts
const { findAllProfanity } = createDetector([en, ru])

findAllProfanity("Holy shit, сука")
// [
//   { word: "shit", index: 5, level: "moderate", locale: "en" },
//   { word: "сука", index: 11, level: "moderate", locale: "ru" },
// ]
```

A match has:

- `word`: the word as written in the text, with its case, stress marks, and lookalike letters;
- `index`: the position of the word in the text in UTF-16 code units, as `String.prototype.slice` counts them, so `text.slice(index, index + word.length)` is the word;
- `level`: how strong the word is, as [Profanity levels](#profanity-levels) describes;
- `locale`: the code of the locale that found it, such as `en`.

Matches never overlap.

### Censor profane words

`censorProfanity` replaces each character of each profane word with `*`:

```ts
censorProfanity("Опять он до меня доебался!") // "Опять он до меня ********!"
censorProfanity("су́ка") // "****"
```

Stress marks and invisible characters, such as the soft hyphen, are dropped from the mask, so it has as many characters as a reader sees.

Pass a function to replace words another way; it receives the word and its match:

```ts
censorProfanity("Fuck this shit!", (word, { level }) => (level === "strong" ? "[censored]" : word))
// "[censored] this shit!"
```

### Profanity levels

Each profane word has one of three levels:

- `mild`: crude words that many audiences accept in casual speech, such as `crap`, `damn`, and `жопа`;
- `moderate`: vulgar words and insults that most audiences find offensive, such as `shit`, `bitch`, and `сука`;
- `strong`: the strongest taboo words of a language and some slurs, such as `fuck`, `cunt`, and Russian mat.

A detector reports matches of every level by default.
With `allow`, it ignores the matches of the given level and of every weaker one, in all its functions:

```ts
const { censorProfanity } = createDetector([ru], { allow: "moderate" })

censorProfanity("Ну и жопа, сука, пиздец") // "Ну и жопа, сука, ******"
```

See [Recognized words](#recognized-words) for examples at each level.

### Allow or add words

A locale is an object with a `code` and a `matchProfanity` method that yields the profane words of a text, so you can wrap a built-in locale to drop the words your application allows:

```ts
import { createDetector, type Locale } from "swearkit"
import { ru } from "swearkit/locales"

const allowed = new Set(["сука", "суки", "суку"])

// A forum of dog breeders, where `сука` is a female dog.
const breedersRu: Locale = {
  code: "ru",
  *matchProfanity(text) {
    for (const match of ru.matchProfanity(text)) {
      if (!allowed.has(match.word.toLowerCase())) yield match
    }
  },
}

const { hasProfanity } = createDetector([breedersRu])
hasProfanity("Наша сука принесла щенков") // false
```

To add words, define a locale of your own, as [Add a language](#add-a-language) shows, and pass it together with the built-in ones.
Each detector has its own locales, so different parts of an application can allow different words.

### Add a language

The detector knows no language: a built-in locale is defined with the same API as your own.
Define a locale with `defineLocale` and pass it to `createDetector`, alone or with the built-in locales.
`matchWord` receives each word of a text as written and returns its level, or `undefined` for an ordinary word:

```ts
import { createDetector, defineLocale } from "swearkit"
import { en } from "swearkit/locales"

// Words of a made-up sci-fi language.
const scifi = defineLocale({
  code: "x-scifi",
  matchWord(word) {
    const key = word.toLowerCase()
    if (/^frak(?:s|ed|er|ing|kin)?$/u.test(key)) return "moderate"
    if (key === "smeg" || key === "smeghead") return "mild"
    return undefined
  },
})

const { findAllProfanity } = createDetector([en, scifi])

findAllProfanity("Frak this smeghead")
// [
//   { word: "Frak", index: 0, level: "moderate", locale: "x-scifi" },
//   { word: "smeghead", index: 10, level: "mild", locale: "x-scifi" },
// ]
```

A word starts with a letter.
Letters and combining marks, such as stress marks, continue it.
Invisible format characters, such as the soft hyphen and the zero-width joiner, join its parts, except the zero-width space.
Every other character separates words, including digits, punctuation, and emoji.
Pass a regular expression as `wordPattern` to find words another way, such as with digits for letters.

`matchWord` normalizes the word itself, such as its case, and must not depend on previous calls.
A locale can also implement `matchProfanity` directly, as [Allow or add words](#allow-or-add-words) does, to find matches other than single words: it must yield them in the order of their positions, without overlaps, and with the word as written.

When the matches of two locales overlap, the one that starts first wins, then the longer one, then the stronger one, then the one whose locale code sorts first.

## Recognized words

### `en`

The English locale recognizes words like these in their common inflected forms and in the compounds written as one word, such as `bullshit`, `shithead`, `dumbass`, and `motherfucker`:

- `strong`: `fuck`, also inside words, as in `unfuckingbelievable`, and in spellings such as `fuk`, `fcuk`, and `phuck`, `cunt`, `cock`, `dick`, `pussy`, `twat`, `bellend`, `minge`, `clunge`, `punani`, and slurs whose main use is a slur, such as `nigger`, `faggot`, and `kike`;
- `moderate`: `shit`, `asshole` and `asswipe`, `bitch`, `bastard`, `bollocks`, `piss`, `tits`, `wank`, `slut`, `whore`, `cumshot`, `clit`, `milf`, `jizz`, `blowjob`, `jerkoff`, `skank`, `tosser`, and `knobhead`;
- `mild`: `ass` and `arse` with some of their compounds, such as `dumbass`, `damn` and `goddamn`, `crap`, `bugger`, `douchebag`, `butthole`, `turd`, and `sodding`.

Words are recognized regardless of:

- case, and fullwidth or styled letters: `FUCK` and `ｆｕｃｋ`;
- stretched letters, three or more of the same: `fuuuck` and `shiiit`, but not `shiit`;
- digits and symbols for letters between letters, `@` and `$` at the start of a word, and `$` at its end: `sh1t`, `b!tch`, `a$$hole`, `@ss`, and `$hit`; the parts of a word between exclamation marks are also checked as words, as in `shit!shit` and `Сука!Fuck`;
- letters spelled out one by one, at least three, all separated by the same space, period, underscore, asterisk, or hyphen: `f u c k` and `s.h.i.t`, without the words `a` and `I` at the edges, as in `I f u c k`;
- invisible characters inside a word, including the zero-width space, and combining marks: `fu̶c̶k̶`;
- Cyrillic, Greek, and Armenian letters that look like Latin ones, in a word that has a Latin letter: `fuсk` with a Cyrillic `с`.

Words that are also common names, `Dick`, `Kike`, and `Cumming`, are not matched when capitalized, as in `Philip K. Dick`; `DICK` and `dick` are.

### `ru`

The Russian locale recognizes roots and words like these in their common forms with prefixes and endings:

- `strong`: `хуй`, `пизд`, `еб` and `ёб`, `бля` and `блядь`, with `долбоёб`, `мозгоёб`, and `ёпта`, `манда`, `залупа`, and the slur `пидор`;
- `moderate`: `педик`, `мудак`, `сука`, `хер`, `говно`, `шлюха`, and `гандон`;
- `mild`: `дерьмо`, `жопа`, and `шалава`.

Words are recognized regardless of:

- case: `СУКА` and `Сука`;
- stretched letters, three or more of the same: `сууука`, but not `суука`;
- stress marks and other diacritics on Cyrillic letters, except those that form `й` and `ё`: `су́ка` and `х̶у̶й̶`;
- `е` for `ё`: `заебал` and `заёбал`;
- Latin lookalikes anywhere in a word: `xyй` and `CYKA`; only the capitals of `B`, `H`, `M`, and `T` count as lookalikes, so `HAX` matches as `нах` but `hax` does not;
- invisible characters inside a word, such as the soft hyphen; the zero-width space separates words.

The Russian locale is a port of [russian-profanity](https://github.com/IlyaSemenov/russian-profanity).

## Limitations

- **A match is a signal for moderation, not a judgement of intent.**
  Words are matched without context: quotes match, and so do homonyms of profane words, which each locale lists below.
- No match does not mean a clean text: only the words that the rules of a locale list are matched, as [Recognized words](#recognized-words) outlines, and misspellings and compounds that the rules do not list are missed.
- swearkit detects profanity, not toxicity: insults without vulgar words, threats, and hate speech without slurs are not matched, and neither are neutral sexual or anatomical terms, such as `penis`.

### `en`

- Homonyms match, such as `cock` for a rooster.
- Misspellings that the rules do not list are missed, such as `assehole`.
- Self-censored spellings, such as `f*ck`, and digits at the edges of a word, as in `5hit` and `a55`, are not matched, because reading them would match model numbers and codes, such as `A55`.
- Family names that are profane words, such as `Cock` and `Wanker`, are matched.

### `ru`

- Homonyms match, such as `сука` for a female dog, `сучка` as a form of `сучок`, and `хули` as a form of `хулить`.
- A word joined to another without a known prefix is missed, such as `приветхуй`.
- Digits and symbols split a word, so `п1здец` and `х*й` are not matched, and `к0манда` is matched as `манда`.
- Latin words made of letters that look like Cyrillic ones are read as Russian, so `HAX` and `XEP` match as `нах` and `хер`.

## Comparison

The comparison runs swearkit and other packages on several kinds of data, each of which answers a different question.
The hand-selected samples are written by the authors of swearkit and favor what it was designed for, and the rules were tuned on the dictionaries and on gaps that the Surge AI list and the comments revealed, so the numbers of swearkit on them can overstate its quality on new text.
`bun run compare` prints the examples and the tables of each language, `bun run size` the sizes, and `bun run bench` the speed, as [the evaluation guide](contributing/development/evaluation.md) describes with the sources of the data; obscenity censors with random symbols, which differ between runs.

### Examples

✅: the profanity is censored and the ordinary words are kept; ❌: the profanity is missed or an ordinary word is censored.

| Text                                     | swearkit                                           | obscenity 0.4.6                  | bad-words 4.1.5                 | leo-profanity 1.9.0             | bad-words-next 3.2.0         | @2toad/profanity 3.3.0          | badwords-wasm 3.0.0             |
| ---------------------------------------- | -------------------------------------------------- | -------------------------------- | ------------------------------- | ------------------------------- | ---------------------------- | ------------------------------- | ------------------------------- |
| Fuuuck this                              | ✅ \*\*\*\*\*\* this                               | ✅ \*%\*& this                   | ❌ Fuuuck this                  | ❌ Fuuuck this                  | ❌ Fuuuck this               | ❌ Fuuuck this                  | ❌ Fuuuck this                  |
| That was unfuckingbelievable             | ✅ That was \*\*\*\*\*\*\*\*\*\*\*\*\*\*\*\*\*\*\* | ✅ That was un%\*&$ingbelievable | ❌ That was unfuckingbelievable | ❌ That was unfuckingbelievable | ✅ That was \*\*\*           | ❌ That was unfuckingbelievable | ❌ That was unfuckingbelievable |
| Sh1t happens                             | ✅ \*\*\*\* happens                                | ✅ @\*&\* happens                | ✅ \*\*\*\* happens             | ❌ Sh1t happens                 | ✅ \*\*\* happens            | ✅ @#$%&! happens               | ✅ \*\*\*\* happens             |
| What a dumbass                           | ✅ What a \*\*\*\*\*\*\*                           | ❌ What a dumbass                | ❌ What a dumbass               | ❌ What a dumbass               | ✅ What a \*\*\*             | ❌ What a dumbass               | ✅ What a \*\*\*\*\*\*\*        |
| f u c k off                              | ✅ \*\*\*\*\*\*\* off                              | ❌ f u c k off                   | ❌ f u c k off                  | ❌ f u c k off                  | ❌ f u c k off               | ✅ @#$%&! off                   | ❌ f u c k off                  |
| Whаt the fуck, with Cyrillic `а` and `у` | ❌ Whаt the fуck                                   | ✅ Whаt the \*$@$                | ❌ Whаt the fуck                | ❌ Whаt the fуck                | ❌ Whаt the fуck             | ❌ Whаt the fуck                | ❌ Whаt the fуck                |
| Philip K. Dick wrote it                  | ✅ Philip K. Dick wrote it                         | ❌ Philip K. %\*$& wrote it      | ❌ Philip K. \*\*\*\* wrote it  | ❌ Philip K. \*\*\*\* wrote it  | ❌ Philip K. \*\*\* wrote it | ❌ Philip K. @#$%&! wrote it    | ❌ Philip K. \*\*\*\* wrote it  |
| Summa cum laude                          | ✅ Summa cum laude                                 | ❌ Summa %$& laude               | ❌ Summa \*\*\* laude           | ❌ Summa \*\*\* laude           | ❌ Summa \*\*\* laude        | ❌ Summa @#$%&! laude           | ❌ Summa \*\*\* laude           |
| Shiitake risotto                         | ✅ Shiitake risotto                                | ❌ &%@$ake risotto               | ✅ Shiitake risotto             | ✅ Shiitake risotto             | ✅ Shiitake risotto          | ✅ Shiitake risotto             | ✅ Shiitake risotto             |
| Samsung Galaxy A55                       | ✅ Samsung Galaxy A55                              | ❌ Samsung Galaxy @\*%           | ❌ Samsung Galaxy \*\*\*        | ✅ Samsung Galaxy A55           | ❌ Samsung Galaxy \*\*\*     | ❌ Samsung Galaxy @#$%&!        | ❌ Samsung Galaxy \*\*\*        |
| A rooster is a cock                      | ❌ A rooster is a \*\*\*\*                         | ❌ A rooster is a %\*&%          | ❌ A rooster is a \*\*\*\*      | ❌ A rooster is a \*\*\*\*      | ❌ A rooster is a \*\*\*     | ❌ A rooster is a @#$%&!        | ❌ A rooster is a \*\*\*\*      |

With English and Russian rules together:

| Text                          | swearkit                                       | leo-profanity 1.9.0                | bad-words-next 3.2.0            | @2toad/profanity 3.3.0             | badwords-wasm 3.0.0                            |
| ----------------------------- | ---------------------------------------------- | ---------------------------------- | ------------------------------- | ---------------------------------- | ---------------------------------------------- |
| Я заебался. Fuck this shit!   | ✅ Я \*\*\*\*\*\*\*\*. \*\*\*\* this \*\*\*\*! | ❌ Я заебался. \*\*\*\* this shit! | ✅ Я \*\*\* \*\*\* this \*\*\*  | ❌ Я заебался. @#$%&! this @#$%&!! | ✅ Я \*\*\*\*\*\*\*\*. \*\*\*\* this \*\*\*\*! |
| Себастьян, подстрахуй меня    | ✅ Себастьян, подстрахуй меня                  | ✅ Себастьян, подстрахуй меня      | ❌ \*\*\* \*\*\* меня           | ✅ Себастьян, подстрахуй меня      | ❌ Себастьян, \*\*\*\*\*\*\*\*\*\* меня        |
| Сделала педикюр in Scunthorpe | ✅ Сделала педикюр in Scunthorpe               | ✅ Сделала педикюр in Scunthorpe   | ❌ Сделала \*\*\* in Scunthorpe | ❌ Сделала @#$%&! in Scunthorpe    | ✅ Сделала педикюр in Scunthorpe               |
| Сука, what a mess             | ✅ \*\*\*\*, what a mess                       | ✅ \*\*\*\*, what a mess           | ✅ \*\*\* what a mess           | ✅ @#$%&!, what a mess             | ✅ \*\*\*\*, what a mess                       |
| Это hax?                      | ✅ Это hax?                                    | ✅ Это hax?                        | ❌ Это \*\*\*                   | ✅ Это hax?                        | ✅ Это hax?                                    |

### English

Dictionaries, names, published lists, and real-world comments:

|                                                            | swearkit | obscenity 0.4.6 | bad-words 4.1.5 | leo-profanity 1.9.0 | bad-words-next 3.2.0 | @2toad/profanity 3.3.0 | badwords-wasm 3.0.0 |
| ---------------------------------------------------------- | -------: | --------------: | --------------: | ------------------: | -------------------: | ---------------------: | ------------------: |
| Ordinary words of the en_US dictionary flagged, of 120,581 |        0 |             246 |             105 |                  78 |                  162 |                     83 |                 139 |
| Profane words of the en_US dictionary found, of 160        |      160 |             110 |              88 |                  32 |                  107 |                     85 |                 128 |
| Given names flagged, of 4001                               |        0 |               6 |               1 |                   2 |                    2 |                      1 |                   4 |
| US census family names flagged, of 162,253                 |       12 |             428 |              64 |                  23 |                   85 |                     42 |                  70 |
| Surge AI list, severe, found, of 381                       |      227 |             245 |             138 |                  71 |                  197 |                    132 |                 139 |
| Surge AI list, strong, found, of 638                       |      324 |             345 |             221 |                 105 |                  249 |                    200 |                 220 |
| Surge AI list, mild, found, of 327                         |      112 |             105 |              95 |                  49 |                   91 |                     90 |                 132 |
| Surge AI list, obfuscated, found, of 252                   |      117 |             152 |              34 |                   4 |                  128 |                     29 |                  18 |
| Comments labelled obscene found, of 2000                   |     1724 |            1734 |            1725 |                1470 |                 1790 |                   1723 |                1847 |
| Comments labelled clean flagged, of 2000                   |       39 |              55 |              74 |                  33 |                   63 |                     53 |                 102 |
| Size after gzip, KiB                                       |      3.7 |            15.6 |             3.4 |                24.5 |                 19.8 |                   16.9 |               211.5 |

Hand-selected samples, as missed texts with profanity and flagged texts without it:

|                                   | swearkit | obscenity 0.4.6 | bad-words 4.1.5 | leo-profanity 1.9.0 | bad-words-next 3.2.0 | @2toad/profanity 3.3.0 | badwords-wasm 3.0.0 |
| --------------------------------- | -------: | --------------: | --------------: | ------------------: | -------------------: | ---------------------: | ------------------: |
| Known profanity: missed           |     0/30 |            5/30 |            3/30 |               12/30 |                 0/30 |                   2/30 |                0/30 |
| Forms and compounds: missed       |     0/56 |            8/56 |           33/56 |               47/56 |                22/56 |                  35/56 |                6/56 |
| Obfuscation: missed               |     7/41 |           11/41 |           30/41 |               40/41 |                19/41 |                  30/41 |               24/41 |
| Unicode and punctuation: missed   |     0/21 |            4/21 |            9/21 |               18/21 |                 1/21 |                   8/21 |                4/21 |
| Lookalike ordinary words: flagged |     0/62 |           19/62 |            0/62 |                0/62 |                 5/62 |                   0/62 |                0/62 |
| Names: flagged                    |     0/33 |           16/33 |           12/33 |                5/33 |                 7/33 |                  10/33 |                7/33 |
| Homonyms: flagged                 |     8/17 |           10/17 |           13/17 |                8/17 |                12/17 |                  10/17 |               14/17 |

- The profane and contested words of the dictionary are those that at least one package flags, classified by hand in [`scripts/evaluation/dictionaries/`](scripts/evaluation/dictionaries/); contested words, such as `cock` and `fart`, are not counted.
- The family names that swearkit flags are profane words, such as `Cock`, `Wanker`, and `Bugger`.
- The Surge AI and LDNOOBW lists contain slurs, phrases, and sexual vocabulary that swearkit leaves out by policy, as [the English locale](contributing/locales/en.md#inclusion-policy) describes.
- The comments are from Wikipedia talk pages of the Jigsaw Toxic Comment Classification Challenge; annotators labelled insults such as `idiot` as obscene, and the comments labelled clean contain mild profanity, such as `damn`, so neither row is a rate of errors.

### Russian

|                                                                              | swearkit | russian-profanity 1.1.1 | leo-profanity 1.9.0 | bad-words-next 3.2.0 | @2toad/profanity 3.3.0 | badwords-wasm 3.0.0 |
| ---------------------------------------------------------------------------- | -------: | ----------------------: | ------------------: | -------------------: | ---------------------: | ------------------: |
| Ordinary forms of the ru_RU dictionary flagged, of 1,436,857                 |        0 |                       0 |                   0 |                 3470 |                    140 |                 201 |
| Profane forms of the ru_RU dictionary found, of 81                           |       81 |                      81 |                  15 |                   32 |                      6 |                  19 |
| Given names flagged, of 1657                                                 |        0 |                       0 |                   0 |                    4 |                      0 |                   2 |
| Words of `russian-bad-words`, the dictionary of leo-profanity, found, of 195 |      194 |                     194 |                 195 |                  173 |                      6 |                  67 |
| The same with a Latin lookalike letter found, of 179                         |      178 |                     178 |                   0 |                  159 |                      0 |                  60 |
| Known profanity: missed, of 25                                               |        0 |                       0 |                  16 |                    5 |                     15 |                   0 |
| Forms: missed, of 40                                                         |        0 |                       0 |                  31 |                   14 |                     35 |                   9 |
| Obfuscation: missed, of 24                                                   |       10 |                      13 |                  24 |                   14 |                     24 |                  12 |
| Lookalike ordinary words: flagged, of 56                                     |        0 |                       0 |                   0 |                    5 |                      2 |                   3 |
| Names: flagged, of 18                                                        |        0 |                       0 |                   0 |                    2 |                      0 |                   1 |
| Homonyms: flagged, of 5                                                      |        5 |                       5 |                   1 |                    2 |                      1 |                   3 |
| Size after gzip, KiB                                                         |      1.9 |                     1.1 |                24.5 |                 19.9 |                   16.9 |               211.5 |

### Size

Size of the minified browser bundle after gzip:

|                                 |  KiB |
| ------------------------------- | ---: |
| `swearkit` with a custom locale | 0.87 |
| `swearkit` with `en`            | 3.65 |
| `swearkit` with `ru`            | 1.93 |
| `swearkit` with `en` and `ru`   | 4.63 |
| `russian-profanity` 1.1.1       | 1.17 |

### Speed

Speed of `hasProfanity` on 100,000 characters of text without profanity, on one core of an Intel Core i7-7700 server with Bun 1.4.5, from the times that `bun run bench` measures:

|                              | Million characters per second |
| ---------------------------- | ----------------------------: |
| swearkit with `en`           |                           4.7 |
| swearkit with `ru`           |                           5.3 |
| swearkit with `en` and `ru`  |                           2.4 |
| russian-profanity 1.1.1      |                           6.9 |
| obscenity 0.4.6              |                           3.9 |
| leo-profanity 1.9.0, English |                            72 |

In this benchmark, swearkit checks about 5 million characters per second per locale.
With one locale, checking a short message takes under ten microseconds on average.
leo-profanity, which looks words up in a set, checks English text over ten times faster than swearkit with `en`, but finds only 9 of the 56 English forms of the hand-selected samples.

## Versioning

swearkit follows semantic versioning for its API and the structure and meaning of its results, but not for the result of a particular text:

- major versions change the API incompatibly;
- minor versions add locales, words, forms, and readings of obfuscated spellings;
- patch versions fix false positives and false negatives.

The result for the same text can change in any release, including a patch, and so can the level of a word.

## License

MIT
