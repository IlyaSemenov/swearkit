# Evaluation

The scripts of `scripts/` measure how swearkit and other packages detect profanity, how large and how fast they are.
They are not part of the package, and their data and the compared packages are downloaded to `.cache/`.

## Prerequisites

- Network access on the first run: the scripts download their sources at pinned commits and check their SHA-256 checksums, so a changed source fails rather than changing the results.
- npm: `scripts/compare/detectors.ts` installs the compared packages to `.cache/compare/` with `npm ci` from `scripts/compare/package-lock.json`, apart from the dependencies of the project.

## Scripts

- `bun run evaluate` prints the scores of swearkit on the hand-selected samples with every text it gets wrong, including the texts with profanity where the words it finds or their positions differ from the marked ones, and the synthetic transformations it misses or flags.
  Run it after each change of a locale.
- `bun run compare [en|ru|mixed]...` prints the tables of the comparison of `README.md` and the words of the dictionaries and names that swearkit gets wrong.
- `bun run bench [en|ru|mixed]...` measures the time of `hasProfanity` on short messages and on 1,000 and 100,000 characters of ordinary words, and of `censorProfanity` on 1,000 characters with profanity, for every compared package; the ordinary texts contain no word that any package flags, so that no package stops early.
- `bun run size` prints the gzipped sizes of the core and of bundles of each locale, and of russian-profanity.

## Kinds of data

Keep the kinds apart when reporting results, because they answer different questions:

- **Hand-selected samples** of `scripts/evaluation/<group>/`, whose format `scripts/evaluation/README.md` describes: regression examples written by the authors of swearkit, so they favor the cases swearkit was designed for and measure no rate of errors.
- **Synthetic transformations** of `scripts/lib/transformations.ts`: the profane and ordinary words of the samples, uppercased, stretched, with stress marks, soft hyphens, leetspeak, `!` for `i` in English, and lookalike letters of another script; they show which spellings a package reads.
- **Published lists**: dictionary coverage on the Surge AI list, by its severity ratings, and the LDNOOBW lists, which mix profanity with sexual vocabulary and brand names, and on `russian-bad-words`, which `leo-profanity` loads as its Russian dictionary and so finds completely.
- **Dictionaries**: every word of the en_US and ru_RU Hunspell dictionaries, with the classification that the next section describes.
- **Names**: the given names of namekit and the family names of the 2010 US census, capitalized.
- **Real-world comments**: 2000 comments of Wikipedia talk pages that annotators of the Jigsaw Toxic Comment Classification Challenge labelled obscene and 2000 that they labelled with no toxicity; the labels count insults such as `idiot` as obscene, and the clean comments contain mild profanity, so neither number is a rate of errors.

The rules were tuned on the dictionaries and on the gaps that the Surge AI list and the comments revealed, so swearkit's results on these datasets can overstate its quality on new text.

## Dictionaries

`scripts/evaluation/dictionaries/<name>.txt` classifies the words of a dictionary that some compared package flags: `profane:` for profanity within the scope of the locale, `contested:` for words with an ordinary and a profane sense or a classification that depends on policy, and every other word is ordinary.

When `bun run compare` prints an ordinary word that swearkit flags, either fix the rules or move the word into its section, following the inclusion policy of the locale document; when a new version of a compared package flags new words, classify those that are not ordinary, so that its false positives stay real.

## Updating the comparison

- To update a compared package of `scripts/compare/package.json`, change its version there, run `npm install --package-lock-only` in `scripts/compare/`, and update the versions in `README.md`.
  Update russian-profanity, a development dependency of the project, as [its synchronization](../locales/ru.md#synchronization-with-russian-profanity) describes.
- After a change of the results, copy the example tables that `bun run compare` prints into `README.md`, and carry the numbers of its other tables into the matching rows of the README tables, whose row names give the totals.
  Carry the sizes of `bun run size` into the table of sizes.
  Update the table of speed from the rows `100,000 characters, hasProfanity` of `bun run bench`: a time in milliseconds gives `100 / milliseconds` million characters per second.
  Measure the speed on a Linux server limited to one CPU core, such as in a container pinned to one core, not on a development machine, and name the processor and the runtime of the measurement.

## Sources

Each source is read at a pinned commit or release:

- Hunspell en_US and ru_RU dictionaries of [LibreOffice](https://github.com/LibreOffice/dictionaries/tree/79195b017e6d70151337856c59e7d13d311d6630), under the licenses of their READMEs; `scripts/lib/hunspell.ts` expands their affixes without combining prefixes with suffixes.
- Given names of [namekit](https://github.com/IlyaSemenov/namekit/tree/62fd93b60ce50f565644991e235eddaca4c3e831), MIT.
- Family names of the [2010 US census](https://www.census.gov/topics/population/genealogy/data/2010_surnames.html), CC0.
- The profanity list of Surge AI, MIT, from the last commit of [a fork](https://github.com/fullfacing/profanity/tree/77dabf36454fd9b0f85c777c2808d416bc41f797), since the original repository is gone.
- [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/tree/5faf2ba42d7b1c0977169ec3611df25a3c08eb13) lists, © 2012–2020 Shutterstock, Inc., CC BY 4.0.
- The training set of the [Jigsaw Toxic Comment Classification Challenge](https://huggingface.co/datasets/thesofakillers/jigsaw-toxic-comment-classification-challenge/tree/50f3c926ec8c07b440cb17b55d8cd80e8484497e), labels under CC0 and comments of Wikipedia under CC BY-SA 3.0.
- `russian-bad-words` 0.5.0 from npm, the Russian dictionary of `leo-profanity`.

The data stays in `.cache/` and is not committed, apart from the classifications of `scripts/evaluation/dictionaries/`.
