import { createDetector } from "swearkit"
import { ru } from "swearkit/locales"

export const { hasProfanity } = createDetector([ru])
