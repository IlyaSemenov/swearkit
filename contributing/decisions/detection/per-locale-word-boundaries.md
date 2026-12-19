# Each locale finds its own words

## Task

A text can mix languages and scripts, and obfuscation mixes scripts inside a word on purpose, as in `fuсk` with a Cyrillic `с` or `xyй` with Latin `x` and `y`.
Adding a locale to a detector must not change how another locale reads a text.

## Chosen design

Each locale tokenizes the whole text with its own word pattern and normalizes each word itself, and every locale sees every word:

- The English locale replaces Cyrillic lookalikes only in a word that has a Latin letter, and the Russian locale replaces Latin lookalikes in any word, so `fuсk` is English and `xyй` is Russian.
- A detector of several locales returns the merge of what each returns alone, which `tests/mixed-language.test.ts` checks on texts with lookalikes, mixed scripts, digits, and stretched letters.

## Alternatives

- **Routing words to a locale by their script, as namekit does for names.**
  It checks each word once, which makes a detector of several locales about as fast as one locale.
  It costs the main signal of obfuscation: a word with letters of two scripts is exactly what writers produce to evade filters, and routing by the majority script would hand `fuсk` to the Russian locale.
  Locales of one script, such as English and German, would also need another way to choose.
- **One shared tokenizer.**
  It saves the second scan.
  It costs the differences that the locales need: English joins letters across digits and symbols, as in `sh1t`, while the Russian locale keeps digits as separators, as russian-profanity does.

## Consequences

The cost of a detector grows with the number of its locales: the benchmark shows a detector of `en` and `ru` about twice as slow as one of them.
