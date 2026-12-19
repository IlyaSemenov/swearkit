# Options for custom words

Applications allow words that a built-in locale matches, or add their own, by wrapping or defining locales, as [custom words through locale wrappers](../contributing/decisions/api/custom-words.md) weighs.
If users find wrappers too verbose, the package could offer helpers instead of options of the core.

## Preliminary decisions

- A helper returns a locale, such as `allowWords(ru, ["сука"])`, so that the core keeps no word lists and no global state.

## Open questions

- Whether an allowed word covers its forms and spellings, such as `суки` and `СУКА`: matching the normalized form needs the normalization of the locale, which locales do not export.
- Whether added words get the normalization of a built-in locale, so that `frak` also matches `FRAK` and `fr4k`.
