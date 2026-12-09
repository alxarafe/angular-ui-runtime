# Angular UI Runtime (AUR)

[Español](README_es.md)

AUR is a reusable, backend-independent Angular UI library for business applications. It provides forms, grids, editing state, validation, internationalization and interchangeable themes, without imposing a backend or application architecture.

**Status:** private experimental prerelease for Angular 22; not published on public npm.

## Requirements

Git, Bash, Docker Engine and internet access on the first run. No host Node.js, npm or Angular CLI is required.

## Installation and packaging

```bash
git clone https://github.com/alxarafe/angular-ui-runtime.git
cd angular-ui-runtime
./bin/pack
```

This produces the seven installable APF archives under `artifacts/`. For installation and configuration in your own Angular application, follow the [installation guide](docs/getting-started.md).

## Run with Docker

```bash
./bin/testbed
```

Open <http://127.0.0.1:4173>. Stop with Ctrl+C. This is the local library QA preview, not a production application.

## Tests

```bash
./bin/test
./bin/check
```

Use `test` for unit/contract checks or `check` for full verification (including unit tests, packaging and Chromium); they need not be run consecutively.

## Documentation

- [Documentation index](docs/README.md)
- [Installation and configuration](docs/getting-started.md)
- [Public API](docs/api-overview.md)
- [Theme and design token contracts](docs/contracts/design-tokens.md)

## License

[Apache-2.0](LICENSE) · [Notices](NOTICE)
