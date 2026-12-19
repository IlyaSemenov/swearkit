# Architecture

swearkit has a core that knows no language and locales that each know one.
The core combines the matches of the locales of a detector into one sequence and builds the results of the detector functions from it; a locale finds the profane words of its language in a text.

## Code map

- [Detection](#detection): `src/detector.ts`, with the public surface in `src/index.ts`.
- [Locales](#locales): `src/locale.ts`, and [Locales](locales.md) for `src/words.ts` and `src/locales/`.
- [Entry points](#entry-points): `src/en.ts`, `src/ru.ts`, `src/locales/index.ts`, and `tsdown.config.ts`.
- Evaluation: `scripts/`, which [the evaluation](development/evaluation.md) describes; it is not part of the package.

## Detection

`createDetector` checks its arguments once and returns four functions that share one pipeline:

- Each locale yields its matches in a text lazily, in the order of their positions.
- Matches of an allowed level are dropped per locale, before merging, so that an allowed match of one locale cannot hide a stronger overlapping match of another.
- The streams are merged into one sequence in the order of positions without overlaps.
- `hasProfanity` and `findProfanity` take the first match of the merged sequence, so they check a text only up to the first match of each locale that the allowed level does not drop, or to its end when there is none; `findAllProfanity` takes all of them; `censorProfanity` replaces each match in the original text.

A match carries the word as written in the text and its index in UTF-16 code units, so `text.slice(index, index + word.length)` is the word: locales normalize a copy of a word and never report positions in the normalized text.

### Merging

Of overlapping matches of different locales, the one that starts first wins, then the longer one, then the one of the stronger level, then the one whose locale code sorts first.
The order of the locales passed to `createDetector` never changes a result, as [order-independent merging](decisions/api/order-independent-merging.md) weighs; `tests/mixed-language.test.ts` checks it together with the isolation of locales: a detector of several locales returns the merge of what each locale returns alone.

A detector of one locale passes its matches through without merging.

### Censoring

The default replacement of `censorProfanity` is `maskWord` of `src/words.ts`: one `*` per code point that a reader sees, without combining marks and invisible format characters, so that `су́ка` becomes `****`.
A custom replacement receives the word and the whole match, so that it can depend on the level or the locale.

### Levels

`profanityLevels` orders the levels from the weakest; the core compares levels only by their rank in it.
Locales assign the levels by the policies of [their documents](locales.md#built-in-locales), and the [levels decision](decisions/api/profanity-levels.md) weighs the three levels against categories and a numeric severity.

## Locales

A `Locale` has a `code` and `matchProfanity`, a scanner of a whole text rather than a classifier of words, as the [scanner interface](decisions/api/scanner-locale-interface.md) weighs, so that a locale decides what a word is:

- It must yield its matches in the order of their positions, without overlaps, with the word as written and its UTF-16 index.
- It must not keep state between calls: the core calls it again for each text and may stop iterating early.
- Its `code` names its language and breaks ties between overlapping matches of different locales.

`defineLocale` builds the scanner that most locales need: it matches the words of the text with a word pattern, `letterWordPattern` by default, and calls `matchWord` with each word as written.
It copies the pattern with the `g` flag and without `y`, so that the pattern of a locale definition may have any flags and is never shared between texts.

A wrapper around a locale is a locale too, such as one that drops matches of allowed words, which is how [the README](../README.md#allow-or-add-words) lets users change the words of a built-in locale without options or global state.

## Entry points

- `swearkit` exports the core and its types; it contains no locale.
- `swearkit/locales` exports the built-in locales, each defined with `/* @__PURE__ */` or as an object literal, so that a bundler drops the locales that an application does not import; `"sideEffects": false` in `package.json` lets it drop unused modules too.

The build keeps one output file per source module, so that a bundler drops a locale that an application does not import as a whole module.
Dropping its statements one by one is not enough: Bun keeps a `/* @__PURE__ */ new RegExp` whose template literal interpolates a string, as the English rules do, in a module with imports.

`tests/package/consumer.package-test.ts` bundles consumers of the packed package and checks that a bundle of one locale has no strings of the other, such as the marker words `womble` of `en` and `мозго` of `ru`.
