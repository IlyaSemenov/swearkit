# More obfuscated English spellings

The English locale misses some common obfuscations, which [obfuscation reading](../contributing/decisions/detection/obfuscation-reading.md) and [the English locale](../contributing/locales/en.md#known-gaps) describe:

- Self-censored spellings with `*` for letters, such as `f*ck`, `f**k`, and `sh*t`: a list of such spellings of the strong and moderate roots may be safer than reading `*` as any letter.
- Circled and other symbol letters, such as `ⓕⓤⓒⓚ`, which Unicode does not count as letters: the word pattern could take them and NFKD turns them into letters.
- Cyrillic `у` for `u`, as in `fуck`, which the lookalike table reads as `y`: rules could accept `y` for `u` in roots where no ordinary word has it.

Measure each change on the dictionary, names, and real-world comments of the comparison before adopting it.
