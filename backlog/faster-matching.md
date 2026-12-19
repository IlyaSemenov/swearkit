# Faster matching

A locale checks every word of a text with a normalization and up to about 30 regular expressions, so swearkit checks about 5 million characters of text per second per locale, while `leo-profanity`, which looks words up in a set, is over ten times faster; the Russian locale takes about a third more time than russian-profanity.

## Ideas

- A prefilter per locale that rejects most words before normalization, such as a test that the word contains a letter that starts or ends some root.
- One combined regular expression per level instead of a list, checked with a single `test`.
- Skipping `matchStretchedWord` for words without a run of three same letters, which the split in `shortenRepeatedLetters` checks already but at the cost of a regular expression.

Measure with `bun run bench`; a change must keep the results of the comparison.
