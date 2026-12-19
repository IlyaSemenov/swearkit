# The order of locales does not matter

## Task

A text in several languages can have overlapping matches of different locales, such as a word with letters of two scripts that each locale reads as its own profanity.
The detector must return one sequence without overlaps.

## Chosen design

Of overlapping matches, the one that starts first wins, then the longer one, then the one of the stronger level, then the one whose locale code sorts first.
`createDetector([en, ru])` and `createDetector([ru, en])` return the same results.

## Alternatives

- **The first locale in the list wins.**
  It lets users prefer a language, such as the main language of a chat.
  It costs a hidden dependency on an argument order that looks insignificant, and the preference rarely matters: overlapping matches of two locales are rare, because each locale reads mostly words of its own script.
- **Return overlapping matches.**
  It shows every reading of a text.
  It costs a contract that `censorProfanity` cannot follow without choosing anyway, and that every caller of `findAllProfanity` would have to resolve.

Revisit when users need a preferred language, as an option rather than as the order of the list.
