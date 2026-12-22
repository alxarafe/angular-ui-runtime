# Angular UI Runtime (AUR)

[![CI (main)](https://github.com/alxarafe/angular-ui-runtime/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/alxarafe/angular-ui-runtime/actions/workflows/ci.yml?query=branch%3Amain+event%3Apush)
[![npm beta](https://img.shields.io/npm/v/@alxarafe/aur/beta)](https://www.npmjs.com/package/@alxarafe/aur)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031)](packages/aur/package.json)
[![Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

[Español](README_es.md)

AUR is a declarative user interface engine for Angular business applications. Describe your forms, tables and actions once, connect your data, and let AUR handle their presentation, editing and local validation.

The same application can change its theme, language and regional formats at runtime. Your application retains control of business rules, permissions and data storage. AUR does not require a particular backend.

**Status:** first public beta `0.9.0-beta.1` for Angular 22. All eight packages are available on npm. The API may change before 1.0; production stability is not claimed.

## Try AUR

Start with [AUR Showcase](https://github.com/alxarafe/aur-showcase), a sample business application with customers, orders and interchangeable themes. Its README explains the current Docker setup.

To explore the library's own interactive test environment, install Git, Bash and Docker Engine. Internet access is needed on the first run; Node.js and Angular CLI are not required on your machine.

```bash
git clone https://github.com/alxarafe/angular-ui-runtime.git
cd angular-ui-runtime
./bin/testbed
```

Open <http://127.0.0.1:4173>. Stop with Ctrl+C.

## Use AUR in your application

Eight packages: `@alxarafe/aur` (runtime and five official themes), `@alxarafe/aur-minimal` (runtime and Default), `@alxarafe/ui-runtime` (standalone engine), and five `@alxarafe/ui-theme-*` packages. Installation does not register or activate themes or load CSS.

In a compatible Angular 22 application, install from npm:

```bash
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

For Default only, use `@alxarafe/aur-minimal@0.9.0-beta.1`. Follow the [getting started guide](docs/getting-started.md) to configure AUR. Use `./bin/pack` to build packages from source for development.

For AI-assisted integration, see the [AI integration guide](docs/ai-integration.md) and [llms.txt](llms.txt).

## Development and documentation

- `./bin/test`: unit and contract tests.
- `./bin/check`: full verification, including package builds and browser tests.
- [Documentation](docs/README.md) · [Public API](docs/api-overview.md) · [Theme customization](docs/contracts/design-tokens.md)

## License

[Apache-2.0](LICENSE) · [Notices](NOTICE)
