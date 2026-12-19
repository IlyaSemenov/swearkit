// Measures the size of browser bundles, which the comparison and the size report print.

import { join } from "node:path"
import { gzipSync } from "node:zlib"

/**
 * Returns the size in bytes of the minified browser bundle of a module and of the files it loads, compressed with gzip.
 *
 * The module is written to `dir`, so that its imports resolve from there.
 */
export async function measureBundle(
  source: string,
  dir: string,
  assets: string[] = [],
): Promise<number> {
  const entry = join(dir, "bundle-entry.js")
  await Bun.write(entry, source)
  const build = await Bun.build({ entrypoints: [entry], target: "browser", minify: true })
  if (!build.success) throw new AggregateError(build.logs, "Failed to bundle a module")
  const files = [
    ...(await Promise.all(
      build.outputs.map(async output => new Uint8Array(await output.arrayBuffer())),
    )),
    ...(await Promise.all(assets.map(asset => Bun.file(asset).bytes()))),
  ]
  return files.reduce((size, file) => size + gzipSync(file, { level: 9 }).length, 0)
}
