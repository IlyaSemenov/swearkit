import { createDetector } from "swearkit"
import { en } from "swearkit/locales"

export const { hasProfanity } = createDetector([en])
