// A consumer module that imports only the locales entry point, with values whose inferred types come from the locales.

import { en, ru } from "swearkit/locales"

export const locales = [en, ru]

export const matchRussian = (text: string) => [...ru.matchProfanity(text)]
