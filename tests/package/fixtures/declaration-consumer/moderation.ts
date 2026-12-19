// Uses the modules of the consumer through their emitted declarations; each checked call stays on one line, where every version of TypeScript reports its error.

import { detector, moderate } from "../declarations/moderation.js"

const result = moderate("Опять заебал")
const word: string | undefined = result.first?.word
const level: "mild" | "moderate" | "strong" | undefined = result.all[0]?.level
const locale: string | undefined = result.all[0]?.locale
const flagged: boolean = result.flagged
const censored: string = result.censored
const replaced: string = detector.censorProfanity("shit", (text, match) => text + match.locale)
void [word, level, locale, flagged, censored, replaced]

// @ts-expect-error The text is a string.
moderate(1)
