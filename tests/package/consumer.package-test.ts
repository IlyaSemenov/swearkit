// Checks the packed package as a consumer project installs it; the `test:package` script builds it first.

import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const root = join(import.meta.dir, "../..")

let consumer: string

/**
 * Runs a command in `cwd` and returns its standard output, throwing with its output on failure.
 *
 * `timeout` limits a command that can hang, in milliseconds: `spawnSync` blocks the event loop, so the timeout of the calling test cannot stop it.
 */
function run(cmd: string[], cwd: string, timeout = 60_000): string {
  const result = Bun.spawnSync({ cmd, cwd, timeout })
  if (result.exitCode !== 0) {
    const outcome = result.exitedDueToTimeout ? "timed out" : "failed"
    throw new Error(`${cmd.join(" ")} ${outcome}:\n${result.stdout}${result.stderr}`)
  }
  return result.stdout.toString()
}

beforeAll(async () => {
  consumer = await mkdtemp(join(tmpdir(), "swearkit-consumer-"))
  // The release publishes with npm; without `--ignore-scripts`, npm runs `prepare`, which installs Git hooks.
  const [{ filename }] = JSON.parse(
    run(["npm", "pack", "--json", "--ignore-scripts", "--pack-destination", consumer], root),
  ) as [{ filename: string }]
  const target = join(consumer, "node_modules/swearkit")
  await mkdir(target, { recursive: true })
  run(["tar", "-xzf", join(consumer, filename), "-C", target, "--strip-components=1"], consumer)
  await cp(join(import.meta.dir, "fixtures"), consumer, { recursive: true })
  await writeFile(join(consumer, "package.json"), JSON.stringify({ type: "module" }))
  await writeFile(
    join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        module: "nodenext",
        target: "esnext",
        strict: true,
        exactOptionalPropertyTypes: true,
        skipLibCheck: false,
        declaration: true,
        emitDeclarationOnly: true,
        // The consumer imports its modules by their file names, as Node.js requires.
        allowImportingTsExtensions: true,
        outDir: "declarations",
        // The DOM library declares `console` of the fixtures instead of the types of Node.js, which the declarations of the package must not need.
        lib: ["esnext", "dom"],
        types: [],
      },
      include: ["*.ts"],
    }),
  )
  await writeFile(
    join(consumer, "tsconfig.declarations.json"),
    JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { noEmit: true, emitDeclarationOnly: false },
      include: ["declarations/**/*.d.ts", "declaration-consumer/*.ts"],
      // TypeScript excludes `outDir` by default.
      exclude: [],
    }),
  )
  // Compile the locales separately because importing the main entry point anywhere in the program can hide missing type exports.
  await writeFile(
    join(consumer, "tsconfig.locales.json"),
    JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { rootDir: "locales-only", outDir: "declarations-locales" },
      include: ["locales-only/*.ts"],
    }),
  )
  await writeFile(
    join(consumer, "tsconfig.locales-declarations.json"),
    JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { noEmit: true, emitDeclarationOnly: false },
      include: ["declarations-locales/**/*.d.ts", "locales-declaration-consumer/*.ts"],
      exclude: [],
    }),
  )
}, 60_000)

afterAll(async () => {
  await rm(consumer, { recursive: true, force: true })
})

describe.each([
  ["pinned", [join(root, "node_modules/.bin/tsc")]],
  // The minimum version that consumers need, as the install section of the user documentation states.
  ["minimum", ["node", Bun.resolveSync("typescript-6/lib/tsc.js", import.meta.dir)]],
])("TypeScript %s", (_, tsc) => {
  test("emits declarations of the consumer and type-checks their use", async () => {
    // Declarations of another version must not pass for the ones of this version.
    await rm(join(consumer, "declarations"), { recursive: true, force: true })
    run([...tsc, "-p", "tsconfig.json"], consumer)
    run([...tsc, "-p", "tsconfig.declarations.json"], consumer)
  }, 60_000)

  test("emits declarations of a consumer of the locales alone and type-checks their use", async () => {
    await rm(join(consumer, "declarations-locales"), { recursive: true, force: true })
    run([...tsc, "-p", "tsconfig.locales.json"], consumer)
    run([...tsc, "-p", "tsconfig.locales-declarations.json"], consumer)
  }, 60_000)
})

describe.each(["node", "bun"])("%s", runtime => {
  test("runs the consumer", () => {
    expect(JSON.parse(run([runtime, "main.ts"], consumer)) as unknown).toEqual({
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
  })
})

describe("a production bundle", () => {
  /** Returns the minified browser bundle of a consumer module of the bundles fixtures, with the escapes of non-ASCII characters decoded. */
  async function bundle(name: string): Promise<string> {
    const build = await Bun.build({
      entrypoints: [join(consumer, "bundles", `${name}.ts`)],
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
