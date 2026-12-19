# More languages

Ukrainian and German are the likely next locales: Ukrainian shares much of Russian mat, and German is a large market for moderation.

## Ukrainian

- Most roots of Russian mat exist in Ukrainian with other endings and letters, such as `хуй`, `піздець`, and `їбати`, so the rules of `ru` are a starting point but cannot be reused as they are: Ukrainian has `і`, `ї`, `є`, and `ґ`, other prefixes, and the apostrophe inside words, as in `з'їбати`.
- Ukrainian and Russian texts share the Cyrillic script, so both locales check the same words: a Russian word with Ukrainian letters must not change how `ru` reads it, and a detector of `uk` and `ru` will often find the same word in both, which the merge resolves by locale code.
- Ukrainian has its own vulgar vocabulary outside the shared roots, such as `срака` and `курва`, which needs a speaker to set levels.

## German

- German writes compounds as one word, such as `Scheißkerl` and `Arschloch`, so the rules need explicit compound parts, as English has, and many more of them.
- Ordinary compounds contain profane roots, such as `Arsch` in `Barsch`, and nouns are capitalized, so the English exemption of capitalized names does not carry over.
- `ß` and umlauts need normalization with their spellings `ss`, `ae`, `oe`, and `ue`.

Each locale needs its suites of `scripts/evaluation/`, a Hunspell dictionary with classified flags, and names of its speakers for the comparison.
