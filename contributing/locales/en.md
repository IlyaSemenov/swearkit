# English locale

The `en` locale lives in `src/locales/en/`: `normalize.ts` turns a word as written into the form that the rules match, `rules.ts` holds the rules and the names they exempt, and `locale.ts` finds the words of a text.
It implements `matchProfanity` itself rather than with `defineLocale`, because a word it reads can contain several matches or a match narrower than the word, as below.

## Inclusion policy

The locale recognizes profanity and vulgar language of English: words whose main use is to be crude, obscene, or abusive, in their inflected forms and in the compounds that English speakers write as one word.

- A word enters when its profane sense is its main use in running text, such as `fuck`, `shit`, and `bitch`.
- A word with a common ordinary sense stays out, even when it is also vulgar, such as `tit` for the bird, `fag` for a cigarette in British English, `prick`, `knob`, `screw`, and `cum` of `summa cum laude`.
  The exception is a word whose profane sense dominates online text so much that leaving it out would make the locale useless, such as `cock`, `dick`, `pussy`, and `ass`: the [hand-selected homonyms](../../scripts/evaluation/en/homonyms.txt) record the cost.
- Slurs enter at the `strong` level when their dominant use is a slur, such as `nigger`, `faggot`, and `kike`, and stay out when they are also ordinary words or names, such as `coon`, `spic`, `dyke`, and `Jap`.
- Neutral sexual and anatomical vocabulary, such as `penis` and `orgasm`, insults without a vulgar sense, such as `idiot` and `retard`, and euphemisms, such as `heck`, stay out: swearkit detects profanity rather than sexual content or toxicity.
- Abbreviations, such as `wtf`, `stfu`, and `lmao`, stay out, because chat text uses them as interjections that many audiences accept.

The [classified dictionary words](../../scripts/evaluation/dictionaries/en_US.txt) apply this policy to every word of the en_US dictionary that some compared package flags.

## Levels

The levels follow the ratings of the UK regulator Ofcom where it rates a word, adjusted to keep each root at one level:

- `strong`: `fuck`, `cunt`, `cock`, `dick`, `pussy`, `twat`, `bellend`, `minge`, `clunge`, `punani`, and the slurs.
- `moderate`: `shit`, `asshole` and `asswipe`, `bitch`, `bastard`, `bollocks`, `piss`, `tits`, `wank`, `slut`, `whore`, `cum` in compounds such as `cumshot`, `clit`, `milf`, `jizz`, `blowjob`, `jerkoff`, `skank`, `tosser`, and `knobhead`.
- `mild`: `ass` and `arse` with some of their compounds, such as `dumbass` and `asshat`, `damn` and `goddamn`, `crap`, `bugger`, `douchebag`, `butthole`, `turd`, and `sodding`.

A word that several rules match takes the strongest of their levels, as the order of the rules from the strongest level ensures; a compound takes the level of the rule that lists it, such as `moderate` for `shitdick`, which the rule of `shit` lists.

## Words and compounds

Each rule matches a whole normalized word, which `rules.ts` documents rule by rule:

- A rule lists the endings of its root, such as `shit` with `ty`, `tier`, and `ting`, and leaves out endings that make ordinary words, such as `craps`, the dice game, and `cocked`, of a gun.
- Compound parts are listed explicitly: a shared list of heads, such as `head` in `shithead` and `hole` in `asshole`, and lists of modifiers of `ass` and `shit`, such as `dumb` in `dumbass` and `bull` in `bullshit`.
  Only `fuck` matches anywhere in a word, as in `unfuckingbelievable`, because no ordinary word contains its letters.
- Shortened and phonetic spellings of `fuck`, such as `fuk`, `fcuk`, and `phuk`, match only as whole words, because of `Fukuoka`, `Phuket`, and the Vietnamese name `Phúc`.

## Names

A word that is both a profane word and a common name is not matched when it is capitalized, with only its first letter uppercase: `Dick`, `Dicks`, `Kike`, a nickname of `Enrique`, and `Cumming`, a family name.
`DICK` and `dick` still match, so a name in capitals is matched too.

Other family names that are profane words, such as `Cock` and `Wanker`, are matched, because their profane use is far more frequent than the names; the comparison lists the family names of the US census that swearkit flags.

## Normalization and obfuscation

`normalizeWord` makes a word comparable with the rules:

- It decomposes the word to NFKD, which turns fullwidth and styled letters, such as `ｆｕｃｋ`, into plain ones.
- It replaces Cyrillic, Greek, and Armenian letters that look like Latin ones, such as `с` in `fuсk`, but only in a word that has a Latin letter, so that Russian words never turn into English ones.
  Cyrillic `у` reads as `y`, its lookalike, so `fуck` is not matched.
- It lowercases the word, removes combining marks and invisible format characters, and reads digits and symbols between letters as letters: `0` as `o`, `1` and `!` as `i`, `3` as `e`, `4` and `@` as `a`, `5` and `$` as `s`, and `7` as `t`.
- It removes the separators of letters spelled out one by one.

Stretched letters, as in `fuuuck`, are shortened as the [locale overview](../locales.md#shared-helpers) describes.

The word pattern decides what the normalization sees, as [obfuscation reading](../decisions/detection/obfuscation-reading.md) weighs:

- Digits and symbols for letters join a word only between letters, as in `sh1t` and `a$$hole`, and `@` and `$` also at its start and `$` at its end, as in `@ss`, `$hit`, and `a$$`.
  A digit or symbol joins only when a letter follows it, after marks at most, and the digit of a keycap emoji, such as `1️⃣`, never joins, so that the emoji separates the words around it, as in `shit1️⃣fuck`.
  A letter after a digit or symbol at the end of a word can start a profane spelled-out word instead, as in `Hi!s.h.i.t`.
  A match that ends with the letter keeps it, as `sh1t` does in `sh1t f u c k`.
  In `d!ck!sh!t.w.a.t`, the match `d!ck!sh` takes `sh`, which leaves `t` to start `t.w.a.t`.
  A word that does not match is tried again without `@` and `$` at its start and `$` at its end, so that a mention such as `@dickhead` matches, unless the rest is a name, as in `@Dick`.
- The locale checks the parts of a word between its exclamation marks, because `!` also ends a sentence without a space after it, as in `shit!shit`, `Сука!Fuck`, and `you!b!tch`, where the `!` of `b!tch` stays in its word.
  Each part matches as a text of its own, and so does each piece of several parts, so that a digit at its edge stays out of a word, as in `Hi!1shit` and `Hi!1b!tch`.
  Several parts match together only when none of them has a match of its own, so that `fuck!you` matches `fuck` alone.
  The cost is that `fuck!ng` matches `fuck` alone too, which leaves `!ng` uncensored.
  The locale never splits a word at the other digits and symbols that it reads as letters, because ordinary words with digits for letters contain profane parts, as `shuttl3cock` does.
- Digits at the edges of a word stay out of it, so that `A55`, a phone model, is not `ass`; `5hit` and `a55` are not matched either.
- At least three single letters form one word when they share the same separator, as in `f u c k` and `s.h.i.t`.
  The separator is a space, period, underscore, asterisk, or hyphen, so `f/u/c/k` forms no word; `f*ck` and `sh*t`, where the asterisk hides a letter, are not matched.
  The words `a` and `I` at the edges of such a group stay out of the match when the rest matches, as in `I f u c k you` and `s h i t a lot`.
- Invisible format characters, including the zero-width space, join letters into one word, as in `f` and `uck` with a zero-width space between them, because English text has no use for them inside a word.

## Known gaps

- Circled letters, such as `ⓕⓤⓒⓚ`, are symbols rather than letters for Unicode, so they form no word.
- An ordinary word with `!` for `i` is matched by its profane part, as `ass!stant` matches `ass`, because the exclamation mark also reads as punctuation; the synthetic transformation `exclamation for i` of the evaluation counts these words.
- An ordinary word spelled out letter by letter that starts with `I` or `a` and continues with a profane word is matched without its first letter, as `I s h i t a`, the name `Ishita`, matches `s h i t`.
- Misspellings and creative compounds that the rules do not list, such as `assehole` and `douchecock`, are not matched; the Surge AI list in the comparison shows how many published entries the rules miss.
