# Evaluation samples

Hand-selected regression examples, one case per line, which `scripts/evaluate.ts` and `scripts/compare/compare.ts` read.

- Square brackets mark each profane word that a detector should find, with the boundaries it should find, such as `What the [fuck]`; a line without brackets is a text without profanity.
- `\uXXXX` stands for the character with that code, so that invisible characters stay visible.
- A line that starts with `#` is a comment.

Each language has a directory with these suites:

- `profanity.txt`: known profanity in its base forms.
- `forms.txt`: inflected, derived, and compound forms.
- `obfuscation.txt`: deliberate obfuscation, including spellings that swearkit does not read.
- `lookalikes.txt`: ordinary words that contain the letters of profanity.
- `names.txt`: given names, family names, and places.
- `homonyms.txt`: profane words in their ordinary senses, which word-based detection cannot tell apart.
- `unicode.txt`: Unicode and punctuation edge cases.
- `contested.txt`: words that detectors classify differently by policy; the evaluation reports how many each detector matches without scoring them.

`mixed/` has messages in several languages for detectors of several locales.

`dictionaries/` classifies the words of Hunspell dictionaries that some compared package flags, as [the evaluation](../../contributing/development/evaluation.md#dictionaries) describes; it has its own format.
