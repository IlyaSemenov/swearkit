# Contributing to swearkit

This guide covers working on the package; [README.md](README.md) covers using it.

## Scripts

- `test`: runs the tests.
- `types`: type-checks the sources and the tests.
- `lint`: lints and formats the code, fixing what it can.
- `build`: builds the package into `dist/`.
- `test:package`: builds the package and tests it as a consumer installs it.
- `evaluate`, `compare`, `bench`, and `size`: measure detection, speed, and size, as the [evaluation guide](contributing/development/evaluation.md) describes.

## Documentation

- [Agent instructions](AGENTS.md): rules for code, documentation, and checks that every change follows.
- [Architecture](contributing/architecture.md): how the core detects profanity with locales, merges their matches, and builds the entry points.
- [Locales](contributing/locales.md): what a locale owns, the shared helpers, how to add a language, and the policy and levels of each built-in locale.
- Conventions:
  - [Documentation](contributing/conventions/documentation.md): where to record knowledge, and how to write each kind of document.
  - [User documentation](contributing/conventions/documentation/user-documentation.md): how to write the package documentation for its users.
  - [Testing](contributing/conventions/testing.md): where to place tests and how to write them.
  - [Supported versions](contributing/conventions/supported-versions.md): how to change the supported versions of TypeScript and the runtimes.
  - [Locale rules](contributing/conventions/locale-rules.md): how to write and check a rule of a locale.
- Development:
  - [Evaluation](contributing/development/evaluation.md): the data and scripts that measure detection, speed, and size, and how to update the comparison of `README.md`.
- [Decisions](contributing/decisions.md): trade-offs between designs, to weigh before proposing another design.
- [Backlog](backlog.md): work to do, ideas, and questions to research.
- [Changesets](.changeset/README.md): how to describe a user-visible change for its release.
