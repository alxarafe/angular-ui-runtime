# Repository overview — historical snapshot

Preserved from the verified grid-sizing source revision before the short README was introduced. Commands and version information describe that revision. For current instructions see the [repository README](../../README.md) and [documentation index](../README.md).

# Angular UI Runtime (AUR)

[![CI](https://github.com/alxarafe/angular-ui-runtime/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/alxarafe/angular-ui-runtime/actions/workflows/ci.yml?query=branch%3Amain+event%3Apush)
[![Declared runtime version](https://img.shields.io/github/package-json/v/alxarafe/angular-ui-runtime/main?filename=projects%2Fui-runtime%2Fpackage.json&label=runtime%20%28declared%29)](https://github.com/alxarafe/angular-ui-runtime/blob/main/projects/ui-runtime/package.json)
[![Angular peer dependency](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Falxarafe%2Fangular-ui-runtime%2Fmain%2Fprojects%2Fui-runtime%2Fpackage.json&query=%24.peerDependencies%5B%22%40angular%2Fcore%22%5D&label=Angular%20peer&color=DD0031)](https://github.com/alxarafe/angular-ui-runtime/blob/main/projects/ui-runtime/package.json)
[![License](https://img.shields.io/github/license/alxarafe/angular-ui-runtime)](https://github.com/alxarafe/angular-ui-runtime/blob/main/LICENSE)

**Angular UI Runtime (AUR)** is a reusable, backend-agnostic UI toolkit for Angular applications. It provides theme resolution, presentation composition, form and grid primitives, immutable editing state, and local data validation without imposing an application architecture or a transport protocol.

AUR is distributed as an **Angular Package Format (APF)** library. Visual themes are separate, optional APF packages. Applications choose which packages, components, and integrations to use.

> **Status: experimental prerelease.** The runtime currently declares `0.3.0-alpha.3`, and the five reference themes declare `0.1.0-alpha.3`. Development has continued without changing those version strings. The packages are private, have not been published to the public npm registry, and are not a certified 1.0 release. Pin the source revision and archive digest when evaluating a build.

## Capabilities

- **Independent themes.** A complete default theme, optional partial themes, deterministic fallback, standalone Angular components, and scoped styles.
- **Semantic iconography.** 53 official identities, a complete Default reference collection and public non-interactive consumption with per-icon fallback; existing functional templates retain their labels.
- **UI composition.** Shell, navigation, panel, forms with tabs/sections/groups, and list/editable-detail grids.
- **Exact field semantics.** Eleven scalar types: `BOOLEAN`, `STRING`, `TEXT`, `INTEGER`, `DECIMAL`, `UUID`, `DATE`, `TIME`, `DATETIME`, `ENUM`, and `BINARY`. Numeric and temporal values can be handled without lossy JavaScript number/date conversion.
- **Immutable document editing core.** Snapshots, dirty-state comparison, keyed nested collections, and add/edit/remove/reorder operations.
- **Local validation.** Field validation, exact numeric and temporal constraints, bounded pattern checks, deferred server checks, and recursive document-level validation.
- **Internationalization.** Reactive English/Spanish messages, consumer-owned catalogs and independent exact regional presentation.
- **Consumer-controlled integration.** Applications retain ownership of authorization, routing, API calls, persistence, server-side validation, business rules, and user workflows.

These capabilities are building blocks, not a complete save-and-reconcile workflow. See [API and feature status](../public/en/reference/api-overview.md) for implemented behavior and known gaps.

## Packages

| Package | Purpose | Declared version |
| --- | --- | --- |
| `@alxarafe/aur` | Normal presentation distribution with runtime and Default | `0.1.0-alpha.1` |
| `@alxarafe/ui-runtime` | UI runtime and public APIs | `0.3.0-alpha.3` |
| `@alxarafe/ui-theme-default` | Complete default presentation | `0.1.0-alpha.3` |
| `@alxarafe/ui-theme-alternative` | Optional field presentation | `0.1.0-alpha.3` |
| `@alxarafe/ui-theme-cyberpunk` | Optional structural presentation | `0.1.0-alpha.3` |
| `@alxarafe/ui-theme-vintage` | Optional CSS-only presentation | `0.1.0-alpha.3` |
| `@alxarafe/ui-theme-high-contrast` | Optional high-contrast presentation | `0.1.0-alpha.3` |

The runtime has no dependency on a visual theme. An application using theme rendering must provide a complete `default` theme; the supplied default package is one option. Optional themes fall back directly to that default. Themes are not loaded or installed dynamically at runtime.

**Compatibility:** Angular `^22.0.0` is the declared peer dependency; the reference themes require the exact runtime prerelease version shown above. Other Angular majors have not been certified. The toolkit does not include Angular itself.

## Build and try it

Requirements: Bash, Git, and access to a running Docker Engine. No host Node.js, npm, or Angular CLI installation is required by the repository scripts. The first run needs internet access for container images and dependencies.

From the repository root:

```bash
./bin/test       # Unit/contract tests in Docker
./bin/check      # Full build, package, consumer and Chromium verification
./bin/pack       # Produce seven APF archives, including the facade
./bin/testbed    # Open the local QA preview on http://127.0.0.1:4173
```

These are separate entry points, not a required sequence. Use focused Docker tests
during development and `./bin/check` for a final functional/infrastructure acceptance.
It already runs the Node suite and packaging; do not repeat `test` or `pack` unless
an invalidated check or an explicit independent reproducibility build requires it.
See the [verification policy](../qa/verification-policy.md).

`./bin/testbed` runs until interrupted with Ctrl+C. It is a repository-local QA fixture, **not** a distributed demo or an application runtime. Each command prints its isolated evidence directory under `artifacts/runs/`; successful APF exports remain available by exact filename under `artifacts/` and are not published automatically. See [verification executions](../qa/verification-runs.md) for snapshot, manifest, external visual-input and consumer compatibility rules.

For installation in your own Angular 22 project, see [Getting started](../getting-started.md). The current package installation route is through locally built `.tgz` archives, not `npm install` from a public registry.

The target registry install is `npm install @alxarafe/aur`: runtime and Default are
mandatory dependencies; no other theme is required. Private local-archive usage
and the ephemeral registry verification are explained in the
[distribution contract](../contracts/aur-distribution.md). Installing a facade
tarball alone does not supply unavailable registry dependencies.

## Minimal application configuration

After installing the facade from an authorized registry (all packages remain private):

```ts
import { ApplicationConfig } from '@angular/core';
import { provideAur } from '@alxarafe/aur';

export const appConfig: ApplicationConfig = {
    providers: [provideAur()],
};
```

Load the default theme stylesheet once in the application's global styles:

```css
@import '@alxarafe/aur/theme.css';
```

This registers the theme infrastructure; it does not automatically create an application screen. Render UI through the public AUR outlets and components, and connect their inputs/events to your own application state. See the [installation and composition guide](../getting-started.md).

## Documentation

- [Getting started: prerequisites, packaging, installation, and local QA](../getting-started.md)
- [Public API overview and current limitations](../public/en/reference/api-overview.md)
- [Theme presentation architecture: implemented boundaries and approved roadmap](../public/en/themes/theme-presentation.md)
- [Semantic iconography: public consumption, overrides and renderer obligations](../public/en/themes/contracts/semantic-icons.md)
- [Guía rápida en español](../es/inicio-rapido.md)
- [Consumer internationalization guide](../public/en/internationalization/internationalization-guide.md)
- [0.9 internationalization readiness audit](../qa/internationalization-readiness.md)

## Design boundaries

AUR is a UI library, not an ERP framework, application generator, router, HTTP client, authentication service, database abstraction, or persistence engine. It does not require any specific backend, API schema, database, or consuming application. Integration adapters belong to consumers.

Its public runtime entry point is `@alxarafe/ui-runtime`. Do not import from this repository's private source paths. All packages use APF and the official public exports.

## License

Apache-2.0. See [LICENSE](../../LICENSE) and [NOTICE](../../NOTICE) for license and attribution information.

## Semantic CSS customization

Optional `--aur-*` properties customize existing presentation without additional
TypeScript configuration. Missing properties keep contextual fallbacks; legacy
`--theme-*` inputs remain supported. New properties win at consumption, with no
shell-specific DOM dependency. See the [design-token contract](../public/en/themes/contracts/design-tokens.md)
for the 52 implemented tokens, scope/precedence, partial density and local examples.
