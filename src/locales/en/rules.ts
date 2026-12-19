import type { ProfanityLevel } from "../../locale"

// Each rule matches a whole normalized word: a root with the compound parts listed for it and the endings it allows.
// Compound parts are listed explicitly, so that `bullshit` and `dumbass` match while the same letters inside ordinary words and names, such as `Yoshitaka`, `class`, and `Hancock`, do not.
// Only `fuck` matches anywhere in a word, as in `unfuckingbelievable`: no ordinary word contains its letters.
// contributing/locales/en.md tells which words the locale recognizes and at which level.

/** Words that follow a root in a compound, such as `head` in `shithead`, with their endings; `bird` is missing because of the ordinary `cockbird`. */
const heads =
  "(?:bag|box|brain|bucket|clown|eater|face|fest|gobbler|hat|head|heel|hole|jockey|kiss|less|lick|list|load|lord|munch|muncher|nut|post|show|smoker|stain|stick|storm|suck|wad|weed|wipe|wit)(?:s|es|ed|d|er|ers|ing)?"

/** Words that precede `ass` and `arse` in a compound, such as `dumb` in `dumbass`. */
const assModifiers =
  "bad|bitch|candy|dumb|fat|half|hard|jack|kick|kiss|lame|lard|punk|smart|tight|wise"

/** Words that precede `shit` in a compound, such as `bull` in `bullshit`. */
const shitModifiers = "ape|bat|bird|bull|chicken|cow|dip|dog|dumb|holy|horse|jack|pig|rat"

const rules: readonly (readonly [ProfanityLevel, RegExp])[] = [
  // Repeated letters, as in `fuuck`, belong to the root, which also takes `ph` for `f` and `v` for `u`.
  // The lookbehind starts a match only at the first `f` or `ph` of a run, which any match after it extends, so that a long run takes linear time.
  ["strong", /(?<!f|ph)(?:f|ph)+u+c+k|fvck/u],
  // Shortened and phonetic spellings match only whole words, because of `Fukuoka`; `phuc` and `fook` are missing because of the Vietnamese name `Phúc` and the Cantonese name `Fook`, and the ending `a` follows only doubled letters because of the Japanese family name `Fuka`.
  [
    "strong",
    /^(?:mother|motha|mutha|mudda|mudder)?(?:(?:fuk|fukk|fck|fcuk|fxck|fucc|phuk|phuq|fuq)(?:s|ed|er|ers|ing|in|k|ked|ker|kers|king|kin|head|heads|wit|wits|tard|tards)?|(?:fukk|fucc)(?:a|as|ah))$/u,
  ],
  // Ordinary words do not start with `cunt`, while `Scunthorpe` contains it.
  ["strong", /^cunt\p{Ll}*$/u],
  // `cocked` and `cocking` are missing because of `half-cocked` and the hammer of a gun, and compounds with `cock` on the right because of `peacock` and `Hancock`.
  [
    "strong",
    /* @__PURE__ */ new RegExp(`^cock(?:s|${heads}|blocks?|blocker|blocking|womble)?$`, "u"),
  ],
  // `dicker`, to haggle, and `Dickens` and `Dickey` are not forms.
  ["strong", /* @__PURE__ */ new RegExp(`^dick(?:s|ed|ing|ish|less|${heads})?$`, "u")],
  ["strong", /^puss(?:y|ys|ie|ies)$/u],
  ["strong", /* @__PURE__ */ new RegExp(`^twat(?:s|ty|waffle|${heads})?$`, "u")],
  ["strong", /^(?:bellends?|minges?|clunges?|punan(?:i|is|y|ny)|poonani)$/u],
  // Slurs whose dominant use is a slur, without the ambiguous ones, such as `fag`, a cigarette in British English, `dyke`, a spelling of `dike`, `spic`, as in the cleaner `Spic and Span`, and `Jap`, an abbreviation in product names; `niggard` is an ordinary word.
  [
    "strong",
    /^(?:nigg(?:er|ers|erz|a|as|az|ah|ahs|uh|uhs)|nig(?:let|nog)s?|fagg?ots?|fag(?:g|gs|gotry|git|gits|get|gets)|k[iy]kes?|wetbacks?|(?:rag|towel)heads?|gooks?|pakis?|darkies?|beaners?|jigg?aboos?|carpetmunchers?)$/u,
  ],
  // `shitake` and the biblical `shittim` are not forms.
  [
    "moderate",
    /* @__PURE__ */ new RegExp(
      `^(?:${shitModifiers}|gob)?shit(?:s|e|es|ey|y|ty|tier|tiest|ting|ted|ter|ters|tery|bird|birds|ass|asses|dick|dicks|${heads})?$`,
      "u",
    ),
  ],
  [
    "moderate",
    /* @__PURE__ */ new RegExp(
      `^(?:${assModifiers})?(?:ass|arse)(?:hole|wipe|kiss|lick)(?:s|es|ed|d|er|ers|ing)?$`,
      "u",
    ),
  ],
  [
    "moderate",
    /^(?:sons?ofa?|sumna)?(?:bitch|biatch|biotch|beyotch|biyatch)(?:s|es|ez|y|ier|iest|ily|iness|ing|in|ed|er|ers|ass|face|tits)?$/u,
  ],
  ["moderate", /^bastards?$/u],
  ["moderate", /^bollo(?:ck|cks|cking|ckings|cked|x)$/u],
  // `Pissarro` is not a form.
  [
    "moderate",
    /* @__PURE__ */ new RegExp(`^piss(?:es|ed|er|ers|ing|in|y|ier|take|takes|${heads})?$`, "u"),
  ],
  // `tit` is missing because of the bird.
  ["moderate", /^(?:tits|titt(?:y|ie|ies))$/u],
  ["moderate", /* @__PURE__ */ new RegExp(`^wank(?:s|ed|er|ers|ing|y|${heads})?$`, "u")],
  ["moderate", /^slut(?:s|ty|tier|tiest|tish)?$/u],
  ["moderate", /^(?:man)?whor(?:e|es|ed|ing|ish|ehouses?|emongers?)$/u],
  // `cum` alone is missing because of the Latin preposition, as in `summa cum laude`.
  ["moderate", /^cum(?:s|shots?|sluts?|ming|med|dumps?|stains?|buckets?|guzzl(?:er|ers|ing))$/u],
  ["moderate", /^(?:clits?|milfs?)$/u],
  ["moderate", /^jizz(?:es|ed|ing|y)?$/u],
  ["moderate", /^(?:blow|hand|rim)jobs?$/u],
  ["moderate", /^(?:jack|jerk)offs?$/u],
  ["moderate", /^skank(?:s|y|ier|iest)?$/u],
  ["moderate", /^(?:tossers?|k?nobheads?|knobends?)$/u],
  [
    "mild",
    /* @__PURE__ */ new RegExp(
      `^(?:${assModifiers})?(?:ass(?:es|ed)?|arse(?:s|d|y)?|(?:ass|arse)${heads})$`,
      "u",
    ),
  ],
  // `damned`, `damning`, and `damnation` are missing because of their religious and legal uses.
  ["mild", /^(?:(?:god)?(?:damn|damnit|dammit)|goddam(?:ned)?)$/u],
  // `craps`, the dice game, `crappie`, the fish, and `crapshoot`, a gamble, are not forms.
  ["mild", /^crap(?:py|pier|piest|per|pers|ped|ping|pola|loads?|holes?)?$/u],
  ["mild", /^bugger(?:s|ed|ing)?$/u],
  ["mild", /^(?:douche(?:bags?|y|nozzles?|canoes?)|buttholes?|buttheads?|turds?|sodding)$/u],
]

/**
 * Returns the level of a word that `normalizeWord` returned, or `undefined` when it is not profane.
 *
 * The rules are ordered from the strongest level, so that a word that several rules match gets the strongest of their levels.
 */
export function matchRules(normalizedWord: string): ProfanityLevel | undefined {
  return rules.find(([, rule]) => rule.test(normalizedWord))?.[0]
}

// Profane words that are also names, which a capital letter followed by lowercase ones marks as names, such as `Dick` in `Philip K. Dick`, `Moby-Dick`, and the sporting goods store `Dick's`, `Kike`, a nickname of `Enrique`, and the family name `Cumming`.
const nameWords = /^(?:dicks?|kikes?|cumming)$/u

/** Checks whether a word as written is a name rather than the profane word with its letters: its normalized form is a name, and its letters, without marks and format characters, are a capital followed by lowercase ones. */
export function isName(word: string, normalizedWord: string): boolean {
  return (
    nameWords.test(normalizedWord) &&
    /^\p{Lu}\p{Ll}+$/u.test(word.replaceAll(/[\p{M}\p{Cf}]/gu, ""))
  )
}
