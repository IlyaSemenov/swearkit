# Decisions

## Project

- [The Russian locale ports russian-profanity](decisions/project/russian-profanity.md): a copy of its rules without a runtime dependency, rather than depending on an API it would export, or deprecating it in favor of `swearkit/ru`.

## API

- [Locales scan whole texts](decisions/api/scanner-locale-interface.md): a locale yields matches in a text, rather than classifying words of a shared tokenizer or being data that the core interprets.
- [The order of locales does not matter](decisions/api/order-independent-merging.md): overlaps resolve by position, length, level, and locale code, rather than by the order of the list or by returning every match.
- [Three levels of profanity](decisions/api/profanity-levels.md): `mild`, `moderate`, and `strong` with `allow`, rather than categories, a numeric severity, or no levels.
- [Custom words through locale wrappers](decisions/api/custom-words.md): wrapping and defining locales, rather than options of `createDetector` or mutable lists.

## Detection

- [Rules match whole words](decisions/detection/whole-word-rules.md): roots with listed prefixes, compound parts, and endings, rather than lists of forms, substring matching, or substrings with exceptions.
- [Each locale finds its own words](decisions/detection/per-locale-word-boundaries.md): every locale tokenizes every text, rather than routing words by script or sharing a tokenizer.
- [Which obfuscated spellings the locales read](decisions/detection/obfuscation-reading.md): English reads digits and symbols between letters, spelled-out letters, and zero-width spaces, but not edge digits or `*`; Russian keeps the reading of russian-profanity.

## Testing

- [Package tests on the sources](decisions/testing/package-tests-on-sources.md): the tests resolve the package name to `src/`, and a package test of its own checks the packed package as a consumer installs it, rather than every test on the built package.
