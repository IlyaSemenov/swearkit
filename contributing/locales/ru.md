# Russian locale

The `ru` locale ports the rules and the normalization of [russian-profanity](https://github.com/IlyaSemenov/russian-profanity) 1.1.1 and keeps its behavior, apart from the differences below.
It lives in `src/locales/ru/`: `normalize.ts` turns a word as written into the form that the rules match, `rules.ts` holds the rules, and `locale.ts` finds the words of a text with the default word pattern of `defineLocale`.

## Inclusion policy

The locale recognizes Russian mat, the vulgar words outside it that most speakers consider obscene, and the slurs `пидор` and `педик`, in their common forms with the prefixes and endings that its rules allow.

- Words with a common ordinary sense stay in when their profane sense dominates, such as `сука` and `хер`, at the cost of the homonyms that [the samples](../../scripts/evaluation/ru/homonyms.txt) list, such as `сучка`, a form of `сучок`, and `хули`, a form of `хулить`.
- Rude words and insults without a vulgar sense, such as `сволочь`, `ублюдок`, and `стерва`, euphemisms, such as `хрен` and `блин`, and sexual slang, such as `трахать` and `дрочить`, stay out.

The [classified dictionary words](../../scripts/evaluation/dictionaries/ru_RU.txt) apply this policy to every word of the ru_RU dictionary that some compared package flags.

## Levels

- `strong`: mat, the roots `хуй`, `пизд`, `еб`, and `бляд` with `долбоёб`, `мозгоёб`, and `ёпта`, the vulgar names of genitals `манда` and `залупа`, and the slur `пидор`.
- `moderate`: `педик`, `мудак`, `сука`, `хер`, `говно`, `шлюха`, and `гандон`.
- `mild`: `дерьмо`, `жопа`, and `шалава`.

## Intentional differences from russian-profanity

- Stretched letters are recognized, as in `сууука` and `хуууй`, as the [locale overview](../locales.md#shared-helpers) describes; russian-profanity reads them only where its rules allow repeated letters in an ending, as in `пиздееец`.
- A match also has the `level` of the word and the `locale` code `ru`, and the function that `censorProfanity` takes receives the match as its second argument.

The other rules, the normalization, the word boundaries, and the default replacement are the same, and `src/locales/ru/russian-profanity.test.ts` checks it: on texts generated from words that both packages read the same way, swearkit finds the same words at the same positions, and censors them the same way, as russian-profanity, except in texts with stretched letters.
Its tests are ported to `src/locales/ru/normalize.test.ts`, `rules.test.ts`, and `locale.test.ts`.

## Synchronization with russian-profanity

Until russian-profanity is deprecated, keep it in step with the locale:

- Make every change of the rules or the normalization of the locale in russian-profanity too, unless it needs what russian-profanity lacks, such as levels or stretched letters; list such a change in the differences above instead.
- After russian-profanity publishes the change, update its version in `package.json`, in this document, and in [its decision](../decisions/project/russian-profanity.md), add the new words to the vocabulary of `src/locales/ru/russian-profanity.test.ts`, and update its version and results in the comparison of `README.md`.

## Known gaps

The gaps of russian-profanity remain:

- Digits and symbols for letters, as in `п1здец` and `х*й`, split a word, and letters spelled out one by one, as in `х у й`, are not joined.
- A profane root merged with another word without a known prefix, as in `приветхуй`, is not matched.
- Latin words in capitals that consist of lookalike letters are read as Russian, so `XEP`, as in the protocol `XEP-0045`, and `HAX` of gaming slang are matched as `хер` and `нах`, while `CYKA` is matched as intended.
