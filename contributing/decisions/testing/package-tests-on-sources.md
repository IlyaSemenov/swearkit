# Package tests on the sources

The tests in `tests/` import the package by its name, `swearkit`, and the test configuration resolves the name to `src/`, such as `paths` of `tests/tsconfig.json` for the type check:

```json
{
  "compilerOptions": {
    "paths": {
      "swearkit": ["../src"]
    }
  }
}
```

So the tests see only what `src/index.ts` exports and run without a build.
The package test, `tests/package/consumer.package-test.ts`, which the `test:package` script runs after the build, checks the packed package instead: a consumer project that installs it emits the declarations of its modules, type-checks them with the pinned and the minimum TypeScript, and runs on Node.js.
It checks a consumer that imports only `swearkit/locales` with the pinned TypeScript, and that a bundle with one locale leaves out the other.
publint and attw of the build check `package.json` and the resolution of the declarations.

The alternatives:

- All tests of `tests/` on the built package through its real `exports` would check the consumer view without a test of its own.
  But they would need a fresh build before every run, and without one the name resolves to a stale `dist`.
