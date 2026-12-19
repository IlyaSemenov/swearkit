// Prints the sizes of the core of swearkit and of what a bundle of each locale contains, as a Markdown table for README.md.
//
// Usage: bun scripts/size.ts

import { join } from "node:path"

import { getVersion } from "./compare/detectors"
import { measureBundle } from "./lib/bundle"
import { cacheDir } from "./lib/cache"
import { formatTable } from "./lib/markdown"

const srcDir = join(import.meta.dir, "../src")
const entry = (path: string) => JSON.stringify(join(srcDir, path))

/** Modules that import what an application of swearkit imports, by what they measure. */
const modules: [string, string][] = [
  [
    "`swearkit`: the core with a custom locale",
    `import { createDetector, defineLocale } from ${entry("index.ts")}; export default createDetector([defineLocale({ code: "xx", matchWord: word => (word === "xx" ? "mild" : undefined) })])`,
  ],
  [
    "`swearkit` with `en` of `swearkit/locales`",
    `import { createDetector } from ${entry("index.ts")}; import { en } from ${entry("locales/index.ts")}; export default createDetector([en])`,
  ],
  [
    "`swearkit` with `ru` of `swearkit/locales`",
    `import { createDetector } from ${entry("index.ts")}; import { ru } from ${entry("locales/index.ts")}; export default createDetector([ru])`,
  ],
  [
    "`swearkit` with `en` and `ru`",
    `import { createDetector } from ${entry("index.ts")}; import { en, ru } from ${entry("locales/index.ts")}; export default createDetector([en, ru])`,
  ],
  [`\`russian-profanity\` ${getVersion("russian-profanity")}`, `export * from "russian-profanity"`],
]

const rows: string[][] = []
for (const [name, source] of modules) {
  // The cache is inside the project, so that `russian-profanity` resolves from its development dependencies.
  rows.push([name, ((await measureBundle(source, cacheDir)) / 1024).toFixed(2)])
}
console.log("Size of the minified browser bundle after gzip, in KiB:\n")
console.log(formatTable(["", "size"], rows))
