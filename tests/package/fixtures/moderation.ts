// A consumer module of the package: its values have inferred types that come from the package, so that their declarations must name its types.

import { createDetector, defineLocale } from "swearkit"
import { en, ru } from "swearkit/locales"

const brand = defineLocale({
  code: "x-brand",
  matchWord: word => (word.toLowerCase() === "frak" ? "moderate" : undefined),
})

export const detector = createDetector([en, ru, brand])

export const lenientDetector = createDetector([en, ru, brand], { allow: "moderate" })

export function moderate(text: string) {
  return {
    first: detector.findProfanity(text),
    all: detector.findAllProfanity(text),
    flagged: detector.hasProfanity(text),
    censored: detector.censorProfanity(text),
    lenient: lenientDetector.censorProfanity(
      text,
      (word, match) => `[${match.level}:${word.length}]`,
    ),
  }
}
