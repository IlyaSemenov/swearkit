import { defineConfig } from "tsdown"

export default defineConfig({
  entry: {
    index: "src/index.ts",
    locales: "src/locales/index.ts",
  },
  format: "esm",
  // One output file per source module, so that a bundler drops a locale that an application does not import as a whole module, by `"sideEffects": false`, rather than by its statements.
  unbundle: true,
  dts: true,
  exports: true,
  publint: true,
  attw: {
    profile: "esm-only",
  },
})
