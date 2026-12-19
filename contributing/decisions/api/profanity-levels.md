# Three levels of profanity

## Task

Applications differ in what they allow: a children's chat may block `crap`, while a forum of adults may allow `жопа` and block only `пизда`.
A detector needs to tell how strong each word is and to ignore weak words when asked.

## Chosen design

Each match has a `level`, `mild`, `moderate`, or `strong`, and `createDetector(locales, { allow })` ignores the matches of an allowed level and of the weaker ones:

```ts
const { censorProfanity } = createDetector([ru], { allow: "moderate" })
censorProfanity("Ну и жопа, сука, пиздец") // "Ну и жопа, сука, ******"
```

The levels are ordinal and the same for all languages; each locale document tells which words take which level.
`allow` is a threshold: allowing a level allows every weaker one, so one level describes the policy.
The caller names the strongest level it allows, so the default, reporting every level, needs no option.

## Alternatives

- **Categories, such as sexual, excretory, and slur.**
  They let an application block slurs but allow sexual vocabulary.
  They cost a classification that overlaps, since many words fit several categories, and that applications rarely act on except to separate slurs.
- **A numeric severity, such as from 1 to 5.**
  It allows finer thresholds.
  It costs consistency: a finer scale would rest on ratings of each word that the project cannot verify, while three levels follow the coarse ratings of regulators such as Ofcom.
- **`minLevel`, the weakest level to detect, as in `{ minLevel: "strong" }`.**
  It names the threshold of the filter directly.
  It costs readability in the application, whose policy says what it allows rather than from which level it detects.
- **No levels: one list.**
  It is the simplest contract.
  It forces applications with a policy to keep their own lists of allowed words.

Revisit when users ask to treat slurs apart from profanity; a category of slurs could then be added beside the levels.
