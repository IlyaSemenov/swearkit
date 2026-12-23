// Checks the packed package as a consumer project installs it; the `test:package` script builds it first.

import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { join } from "node:path"

import { type Consumer, createConsumer } from "npm-consumer"

let consumer: Consumer

beforeAll(async () => {
  consumer = await createConsumer({
    fixtures: join(import.meta.dirname, "fixtures"),
  })
}, 60_000)

afterAll(() => consumer?.dispose())

// Check the pinned TypeScript version and the minimum version stated in the install section of the user documentation.
test.each(["typescript", "typescript-6"])(
  "emits declarations of the consumer and type-checks their use with %s",
  compiler => consumer.checkDeclarations({ compiler }),
  60_000,
)

// Check the locales apart from the main entry point, which could hide a type that the locales do not export.
test(
  "emits declarations of a consumer of the locales alone and type-checks their use",
  () =>
    consumer.checkDeclarations({
      include: ["locales-only/*.ts"],
      declarationConsumer: "locales-declaration-consumer",
    }),
  60_000,
)

test.each(["node", "bun"])(
  "runs the consumer on %s",
  async runtime => {
    const { stdout } = await consumer.run(runtime, ["main.ts"])
    expect(JSON.parse(stdout) as unknown).toEqual({
      first: { word: "заебался", index: 2, level: "strong", locale: "ru" },
      all: [
        { word: "заебался", index: 2, level: "strong", locale: "ru" },
        { word: "Fuck", index: 12, level: "strong", locale: "en" },
        { word: "frak", index: 22, level: "moderate", locale: "x-brand" },
        { word: "жопа", index: 28, level: "mild", locale: "ru" },
      ],
      flagged: true,
      censored: "Я ********. **** this ****, ****!",
      lenient: "Я [strong:8]. [strong:4] this frak, жопа!",
    })
  },
  60_000,
)

describe("a production bundle", () => {
  /** Returns the minified browser bundle of a consumer module of the bundles fixtures, with the escapes of non-ASCII characters decoded. */
  async function bundle(name: string): Promise<string> {
    const build = await Bun.build({
      entrypoints: [join(consumer.dir, "bundles", `${name}.ts`)],
      target: "browser",
      minify: true,
    })
    if (!build.success) throw new AggregateError(build.logs, `Failed to bundle ${name}`)
    const code = await build.outputs[0]!.text()
    return code.replaceAll(/\\u([\da-f]{4})/giu, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    )
  }

  // Words that only the rules of one locale contain.
  const englishMarker = "womble"
  const russianMarker = "мозго"

  test("of the Russian locale alone has no English rules", async () => {
    const code = await bundle("ru")
    expect(code).toContain(russianMarker)
    expect(code).not.toContain(englishMarker)
  })

  test("of the English locale alone has no Russian rules", async () => {
    const code = await bundle("en")
    expect(code).toContain(englishMarker)
    expect(code).not.toContain(russianMarker)
  })
})
