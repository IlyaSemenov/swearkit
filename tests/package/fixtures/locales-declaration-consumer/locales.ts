// Uses the declarations of the consumer of the locales alone.

import { locales, matchRussian } from "../declarations/locales-only/locales.js"

const code: string | undefined = locales[0]?.code
const level: "mild" | "moderate" | "strong" | undefined = matchRussian("сука")[0]?.level
void [code, level]
