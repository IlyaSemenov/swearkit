# Locales scan whole texts

## Task

A detector of several languages needs each locale to find its words in a text.
Languages differ in what a word is: English reads `sh1t` and `f u c k` as words, Russian keeps digits as separators, as russian-profanity does, and a future locale may need multi-word phrases or another script.

## Chosen design

A `Locale` is a scanner: `matchProfanity(text)` yields the matches of the locale in the whole text, with the word as written and its UTF-16 index.
`defineLocale({ code, wordPattern, matchWord })` builds the scanner of a locale that checks words one by one, as `ru` does.
`en` implements the scanner itself, because a word it reads can yield a match narrower than the word, as `f u c k` in `I f u c k you`, or several matches, as in `shit!shit`.

```ts
const brand = defineLocale({
  code: "x-brand",
  matchWord: word => (/^frak/iu.test(word) ? "moderate" : undefined),
})
```

## Alternatives

- **A word classifier, `matchWord(word)`, with a tokenizer in the core.**
  It gives a smaller contract and one pass of tokenization for all locales.
  It costs the independence of locales: either one tokenizer serves all languages, so English digit reading would split Russian words differently, or the core needs per-locale tokenizers, which is the chosen design with an extra layer.
  Multi-word matches, such as `son of a bitch`, would need a second mechanism.
- **A declarative locale: word lists and patterns that the core interprets.**
  It makes locales data that tools can analyze and merge.
  It costs a rule language in the core, which the project avoids: both locales need tables of lookalike letters, and `en` also needs exceptions of names by capitalization and retries without edge symbols, which are code.

## Consequences

- Each locale tokenizes the text on its own, so a detector of two locales scans a text twice: a detector of `en` and `ru` checks a text about twice as long as one of them alone.
- A locale can be wrapped, as the README shows for allowing words, because a wrapper only filters or adds matches.

Revisit when a locale needs to share work with others, such as a costly segmentation of a script without spaces.
