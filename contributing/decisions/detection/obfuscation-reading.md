# Which obfuscated spellings the locales read

## Task

Writers hide profanity with digits and symbols for letters, as in `sh1t` and `п1здец`, with separators between letters, as in `f u c k`, and with invisible characters, as in `f` followed by a zero-width space and `uck`.
Reading such spellings finds more profanity, but the same reading turns ordinary text into profanity, such as `A55`, a phone model, read as `ass`.

## Chosen design

The English locale reads digits and symbols for letters between letters, `@` and `$` also at the start of a word and `$` at its end, letters spelled out one by one with the same separator when there are at least three, and joins letters across invisible format characters, including the zero-width space.
It reads no digit at the edge of a word and no symbol that hides a letter, as `*` in `f*ck` does.

The Russian locale keeps the reading of russian-profanity: digits, symbols, and separators split words, and only the zero-width space of the format characters splits them too.

## Alternatives

- **Read digits at the edges of English words.**
  It would find `5hit` and `a55`.
  It costs model numbers and codes, such as `A55` and `S3x`, which product names and chat text contain far more often than these spellings.
- **Read `*` as any letter, as in `f*ck` and `sh*t`.**
  It would find the most common self-censored spellings.
  It costs a decision about what `*` hides that a rule cannot make in general, such as `f**k` against `f**t`, and such spellings are already censored by their writers; the backlog item [More obfuscated English spellings](../../../backlog/english-obfuscation.md) tracks them.
- **Read digits and symbols for letters in Russian words.**
  It would find `п1здец` and `х*й`, and it would remove the false positives that splitting causes, such as `манда` in `к0манда` and `хер` in `З@хер`, which the synthetic leetspeak of the comparison shows.
  It costs a reading of its own that nobody has measured: which digit stands for which letter, such as `3` for `з` or `е`, and which words with digits it turns into profanity.
  The port keeps the behavior of russian-profanity until that reading is designed and measured.

Revisit the Russian reading together with the backlog item [Obfuscated Russian spellings](../../../backlog/obfuscated-russian-spellings.md).
