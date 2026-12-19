# The Russian locale ports russian-profanity

## Task

[russian-profanity](https://github.com/IlyaSemenov/russian-profanity) is a published package of the same author that detects Russian profanity with whole-word rules.
swearkit needs a Russian locale of the same quality, and both packages need maintenance when the rules change.

## Chosen design

The `ru` locale copies the normalization of russian-profanity 1.1.1 and its rules, split by level, and extends them, as [the Russian locale](../../locales/ru.md#intentional-differences-from-russian-profanity) lists; swearkit has no runtime dependency on russian-profanity.
russian-profanity is a development dependency: `src/locales/ru/russian-profanity.test.ts` compares the two on generated texts, and the comparison and the benchmark measure them side by side.

## Alternatives

- **swearkit depends on russian-profanity, which exports an API for locales, such as `normalizeWord` and a `matchWord` that returns a level.**
  It keeps one copy of the rules, and fixes reach the users of both packages with one release of russian-profanity.
  It costs russian-profanity an API shaped by swearkit: levels, which it does not have, and the reading of stretched letters, which only swearkit recognizes and which would either move into it, changing its behavior, or stay in swearkit as a second layer.
  A change that needs a new API, such as a new level, would need releases of both packages in order, and swearkit users would install two packages for one locale.
- **Deprecate russian-profanity in favor of swearkit with the `ru` locale.**
  A detector of `ru` has the functions of russian-profanity with the same names and arguments, so moving is a change of the import and one call of `createDetector`, and its matches add `level` and `locale` to `word` and `index`.
  It costs users of russian-profanity a bundle about 0.8 KiB larger after gzip, of 1.9 KiB instead of 1.2 KiB, and about a third more time to check 100,000 characters without profanity on one core of a server, which the benchmark measures; code that compares matches by deep equality to `{ word, index }` must change.
  Russian-speaking users who find russian-profanity by its Russian documentation need an equivalent page for swearkit.
- **Keep both packages and port changes by hand.**
  It is the current state: each package stays small and independent.
  It costs two changes for every fix of the rules; the differential test catches a divergence only after russian-profanity publishes the change.

## When to revisit

Choose between the alternatives before the first release of swearkit: a deprecation needs the Russian documentation of swearkit to cover what russian-profanity documents, and a dependency needs the locale API in russian-profanity first.
