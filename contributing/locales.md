# Locales

A locale finds the profanity of one language in a text and tells the level of each word, as the [architecture](architecture.md#locales) describes the contract.
Everything that depends on the language stays in its locale: what a word is, how its spelling is normalized, which words are profane, and at which level.

## Structure of a built-in locale

A built-in locale lives in `src/locales/<code>/`, with the tests of each module beside it:

- `normalize.ts` exports `normalizeWord`, which turns a word as written into the form that the rules match, such as lowercase with lookalike letters of other scripts replaced.
- `rules.ts` exports `matchRules`, which returns the level of a normalized word, and, when the locale needs them, checks of its exceptions, such as `isName` of `en`; [the rule conventions](conventions/locale-rules.md) tell how to write a rule.
- `locale.ts` exports the locale, created with `defineLocale` and marked `/* @__PURE__ */`, so that a bundle without the locale drops it; it may pass its own word pattern, or implement `matchProfanity` itself in an object literal, which a bundle drops as well, when a word can hold several matches, as in `en`.

Each locale owns its tokenization and normalization, so a locale cannot change how another one reads a text, as [per-locale word boundaries](decisions/detection/per-locale-word-boundaries.md) weighs.

## Shared helpers

`src/words.ts` holds what several locales use, and a helper moves there at its second use:

- `letterWordPattern` is the default word pattern of `defineLocale`: letters and combining marks, joined by invisible format characters other than the zero-width space, as its comments describe.
- `matchStretchedWord` reads a word with stretched letters, such as `fuuuck` and `сууука`, as the word it stretches: if the normalized word does not match, it tries the spellings with each run of three or more same letters shortened to one and to two letters.
  Only the first four runs give both spellings, and the later ones are shortened to one letter, which bounds the number of spellings.
  A run of two letters stays, so that `assess` does not turn into `asses`.

## Adding a built-in locale

- Create `src/locales/<code>/` as above, and export the locale from `src/locales/index.ts`.
- Write the inclusion policy and the levels in `contributing/locales/<code>.md`, and add the locale to `README.md`, in alphabetical order: to the list of built-in locales with its size, and to the sections Recognized words, Limitations, and Comparison.
- Add the evaluation suites of `scripts/evaluation/<code>/`, as [the evaluation](development/evaluation.md) describes, and the transformations of the language to `scripts/lib/transformations.ts`.
- Add the locale to the package test `tests/package/consumer.package-test.ts`, so that it checks that a bundle with the other locales leaves the new one out.
- Check that adding the locale changes no result of the others: `tests/mixed-language.test.ts` compares a detector of several locales with the results of each locale alone.

## Built-in locales

- [English](locales/en.md): inclusion policy, levels, compounds, names, and the reading of obfuscated spellings.
- [Russian](locales/ru.md): the port of russian-profanity, its levels, and the intentional differences from it.
