# Locale rules

These rules apply when adding or changing a rule of a locale in `src/locales/<code>/rules.ts`.

- Anchor a rule to the whole normalized word with `^` and `$`, as [whole-word rules](../decisions/detection/whole-word-rules.md) weighs; let a root match inside a word only when no ordinary word or name contains its letters, and say so in a comment.
- List the prefixes, compound parts, and endings of a root explicitly, and name in a comment beside the rule the ordinary words that a missing ending or part keeps out, such as `craps` for `crap`; a compound part that several roots take goes into a shared list, such as `heads` of the English rules.
- Keep the rules ordered from the strongest level, so that a word that several rules match gets the strongest level, and give each root one level, as the document of the locale lists them.
- Build a rule from strings with `/* @__PURE__ */ new RegExp(...)`, so that bundles without the locale drop it.
- Add the forms that a rule matches to the table of its root in `rules.test.ts`, and the ordinary words it must not match to the table of words it does not match.
- Run `bun run compare <code>` before and after the change: the change must add no false positive among the ordinary words of the dictionary and the names, unless the document of the locale accepts it, and each word of the dictionary that it newly flags goes into the `profane:` or `contested:` section of `scripts/evaluation/dictionaries/`, as [the evaluation](../development/evaluation.md#dictionaries) describes.
- Update the policy and levels in `contributing/locales/<code>.md`, the Recognized words section of `README.md`, and the tables of the comparison in `README.md` when the results change.
- Make a change of the Russian rules in russian-profanity too, as [the Russian locale](../locales/ru.md#synchronization-with-russian-profanity) describes.
