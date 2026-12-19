# Obfuscated Russian spellings

The Russian locale does not read digits and symbols for letters, as in `п1здец` and `х*й`, or letters spelled out one by one, as in `х у й`, and digits split words, so `к0манда` is matched as `манда`; [obfuscation reading](../contributing/decisions/detection/obfuscation-reading.md) gives the reasons.

## To find out

- Which digits and symbols writers use for which Cyrillic letters, such as `3` for `з`, `0` for `о`, `6` for `б`, and `@` for `а`, from real messages rather than from guesses.
- How many ordinary words of the ru_RU dictionary, written with such substitutions, the reading would match, measured with the transformations of `scripts/lib/transformations.ts`.
- Whether joining spelled-out letters, as the English locale does, is safe for Russian, where single-letter words such as `в`, `с`, `у`, `и`, and `я` are common.

Make the change in russian-profanity too, as [the Russian locale](../contributing/locales/ru.md#synchronization-with-russian-profanity) describes, unless it needs what russian-profanity lacks.
