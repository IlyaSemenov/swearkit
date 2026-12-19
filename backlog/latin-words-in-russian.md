# Latin words read as Russian

The Russian locale replaces Latin lookalike letters in every word, so words written only in such letters are read as Russian: `CYKA` is matched as intended, but so are `HAX` of gaming slang and `XEP` of protocol names, as `нах` and `хер`.
The lowercase `b`, `h`, `m`, and `t` are not lookalikes, so `hax` stays clean, but a capital at the start is enough: in a detector of `en` and `ru`, the family name `Hax` is a false positive in English text.

## To find out

- How often all-Latin spellings, such as `cyka`, `xep`, and `xyu`, occur in real Russian messages, against the English words and names that the rule turns into profanity; the comparison prints the census family names that the mixed detector flags.
- Whether to read an all-Latin word as Russian only when it matches a short list, such as `cyka`, or only next to Cyrillic words.

Make the change in russian-profanity too, as [the Russian locale](../contributing/locales/ru.md#synchronization-with-russian-profanity) describes, unless it needs what russian-profanity lacks.
