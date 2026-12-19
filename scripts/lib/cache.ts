// Downloads files of evaluation sources to `.cache/`, so that scripts work offline after the first run and check what they read.

import { createHash } from "node:crypto"
import { mkdir } from "node:fs/promises"
import { dirname, join } from "node:path"

export const cacheDir = join(import.meta.dir, "../../.cache")

/**
 * Returns the bytes of a file of the cache, downloading it from `url` on the first run.
 *
 * Throws when the SHA-256 checksum of the file differs from `sha256`, so that a changed source fails loudly instead of changing the results; a download that fails the check is not saved.
 */
export async function readCachedFile(
  path: string,
  url: string,
  sha256: string,
): Promise<Uint8Array> {
  const file = Bun.file(join(cacheDir, path))
  if (await file.exists()) {
    const bytes = await file.bytes()
    checkSha256(bytes, sha256, `${file.name}. Delete the file to download it again`)
    return bytes
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to download ${url}: ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  checkSha256(bytes, sha256, url)
  await mkdir(dirname(file.name!), { recursive: true })
  await Bun.write(file, bytes)
  return bytes
}

/** Throws when the SHA-256 checksum of bytes differs from `sha256`, naming their source. */
function checkSha256(bytes: Uint8Array, sha256: string, source: string): void {
  const actual = createHash("sha256").update(bytes).digest("hex")
  if (actual !== sha256) throw new Error(`Unexpected SHA-256 ${actual} for ${source}.`)
}

/** Returns the text of a file of the cache, as `readCachedFile` describes. */
export async function readCachedText(path: string, url: string, sha256: string): Promise<string> {
  return new TextDecoder().decode(await readCachedFile(path, url, sha256))
}
