# Rules match whole words

## Task

Profanity detection must find inflected and compound forms, such as `заебал`, `уёбок`, `bullshit`, and `motherfucker`, without matching ordinary words that contain the same letters, such as `требует`, `застрахуй`, `assistant`, and `Scunthorpe`.

## Chosen design

A locale splits a text into words, normalizes each word, and matches it against rules that each describe a whole word: a root with the prefixes or compound parts listed for it and the endings it allows.
A root whose letters also start ordinary words lists only the endings of its profane forms, such as `сука` but not `сукно`, and `crap` but not `craps`.
Only roots that no ordinary word contains match inside a word, which in English is only `fuck`.

## Alternatives

- **A list of word forms, as `russian-bad-words` and `leo-profanity` have.**
  It is the simplest to review: every matched form is written out.
  It costs coverage, because Russian forms multiply with prefixes and endings, and the comparison shows lists missing forms such as `заеба́лся` and `отъебись`; it also costs size, since the lists weigh tens of kilobytes.
- **Substring matching of roots, as `bad-words-next` does for Russian.**
  It finds every form and compound.
  It costs false positives in ordinary words and names, such as `Себастьян` and `педикюр`, which the comparison counts by the thousand in the ru_RU dictionary.
- **Substring matching with lists of exceptions, as `obscenity` does.**
  It finds compounds that no rule lists, such as `shitweasel`.
  It costs an exception for every ordinary word that contains a root, a list that is never complete: the comparison shows `obscenity` flagging hundreds of words of the en_US dictionary.

## Consequences

Compounds and misspellings that no rule lists are missed, such as `приветхуй` and `assehole`, while false positives on dictionaries stay near zero.
On the obfuscated Surge AI entries, `obscenity` finds 152 of 252 and swearkit finds 117.
