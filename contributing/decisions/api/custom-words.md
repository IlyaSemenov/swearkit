# Custom words through locale wrappers

## Task

Applications need to allow a word that a built-in locale matches, such as `сука` in a dog breeders' forum, or to add words, such as the name of a competitor.
Global state would let one module of an application change the words of all others, so the words must be set per detector.

## Chosen design

The package has no options for words: a locale that adds words is defined with `defineLocale`, and a locale that allows words wraps a built-in one and drops its matches, as the README shows.
Both are passed to `createDetector` like any locale.

## Alternatives

- **Options of `createDetector`, such as `allow: ["сука"]` and `add: ["frak"]`.**
  They are shorter to write and to discover in the types.
  They cost a decision of the core about what a word is, which only locales know: whether `allow: ["сука"]` covers `суки` and `СУКА`, and in which locale.
  The wrapper leaves that decision to the user, who sees the matches.
- **Mutable lists, as `leo-profanity` has.**
  They cost the global state above.

Revisit when wrappers turn out to be a common need; the backlog item [Options for custom words](../../../backlog/options-for-custom-words.md) collects the open questions.
