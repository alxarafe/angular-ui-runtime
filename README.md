# Angular UI Runtime (AUR)

[![npm beta](https://img.shields.io/npm/v/@alxarafe/aur/beta)](https://www.npmjs.com/package/@alxarafe/aur)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031)](packages/aur/package.json)
[![Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue)](LICENSE)

[Español](README_es.md)

**One application. Multiple identities.**

AUR is a declarative UI runtime for Angular business applications, designed for multi-brand SaaS, white-label products and reseller editions. Describe your forms, tables, pages, navigation and actions once, connect them to your application's data and commands, and let AUR handle their presentation, editing, local validation and interaction behavior.

AUR separates business functionality from visual identity. The same application can deliver different visual experiences and brands—through official or external themes—without duplicating its forms, validation or workflows. Language and regional formats can also change at runtime. Your application retains ownership of data, business rules, permissions, routing and persistence; AUR does not require a particular backend.

**Status:** first public beta `0.9.0-beta.1` for Angular 22. All eight packages are available on npm for evaluation, integration and feedback. The API may evolve before 1.0; production stability is not yet guaranteed.

[Try the Showcase](https://github.com/alxarafe/aur-showcase) · [Getting started](docs/public/en/getting-started/getting-started.md) · [Public documentation](docs/public/README.md)

## One application, multiple identities

The same AUR testbed screens across the five official themes:

| Default | Alternative |
| --- | --- |
| <img src="tests/visual-references/official-themes/desktop/default/viewport.png" alt="Default theme in the AUR testbed" width="400"> | <img src="tests/visual-references/official-themes/desktop/alternative/viewport.png" alt="Alternative theme in the AUR testbed" width="400"> |
| **Default** — light business reference and technical fallback. | **Alternative** — dark variant of Default. |
| **Cyberpunk** | **Vintage HAL NR/1** |
| <img src="tests/visual-references/official-themes/desktop/cyberpunk/viewport.png" alt="Cyberpunk theme in the AUR testbed" width="400"> | <img src="tests/visual-references/official-themes/desktop/vintage/viewport.png" alt="Vintage HAL NR/1 theme in the AUR testbed" width="400"> |
| **Cyberpunk** — neon presentation specializing shell, navigation and panel. | **Vintage HAL NR/1** — classic desktop presentation with its own shell, navigation and menus. |
| **High Contrast** | **External themes** |
| <img src="tests/visual-references/official-themes/desktop/high-contrast/viewport.png" alt="High Contrast theme in the AUR testbed" width="400"> | Create your own visual identity through the public theme package contracts. [Create a theme](#create-a-theme). |
| **High Contrast** — black/yellow palette, stronger borders and focus outlines, larger root-relative text. | |

These real AUR testbed captures illustrate the differences in presentation between themes. See [theme architecture](docs/public/en/themes/theme-presentation.md).

## Why AUR

- **Build business functionality once.** Semantic contracts keep forms, lists, navigation, actions and validation independent from a single visual implementation.
- **Make brand and presentation a choice.** Official and external themes can implement different presentations through public contracts. Change visual identity within the documented boundaries without forking application logic.
- **Keep architecture boundaries clear.** Your application owns data, business rules, permissions, routing and persistence. AUR owns reusable UI semantics and behavior; themes own representation.
- **Compose declaratively.** Describe screens from semantic components and application-owned content instead of rebuilding controls and interaction rules for every product or brand.
- **Extend through public contracts.** Use documented roles, design tokens, semantic icons and presentation specialization rather than relying on another theme's private DOM or selectors.
- **Preserve data fidelity.** Canonical values, including large integers and exact decimals, remain lossless when regional formatting is applied. Language and locale are configured independently.

## Where AUR fits

- **Multi-brand and white-label products:** deliver the same business capabilities under different visual identities without maintaining forks of forms and workflows.
- **SaaS business applications:** share product logic while presentation evolves, including dark, high-contrast or specialized themes.
- **Reseller and distributor editions:** package a distinct look without copying application screens or reimplementing validation and interaction rules.
- **ERP, CRM and back-office suites:** describe reusable business screens and actions once across modules and keep semantic behavior consistent.
- **Modernizing existing Angular applications:** adopt public semantic contracts incrementally while retaining application ownership of data, permissions and routing.

AUR is UI infrastructure; it does not provide billing, authorization, persistence or a complete backend.

## Integration principles

Use public contracts and existing semantic components to keep UI definitions independent of theme identity. Application-owned content can be integrated through documented projection, roles and tokens.

Consult the [public API and limitations](docs/public/en/reference/api-overview.md) and [presentation specialization guide](docs/public/en/themes/presentation-specialization-guide.md) before extending AUR. Avoid relying on private DOM, reimplementing existing components or repairing official themes with application CSS. Report gaps with a minimal reproduction and validate layout, keyboard access, focus and contrast across supported themes.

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

Eight packages: `@alxarafe/aur` (runtime and five official themes), `@alxarafe/aur-minimal` (runtime and Default), `@alxarafe/ui-runtime` (standalone engine), and five `@alxarafe/ui-theme-*` packages. Installing packages adds dependencies to the project. Registering available themes, loading their CSS and selecting the active theme are separate application configuration steps.

In a compatible Angular 22 application, install from npm:

```bash
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

For Default only, use `@alxarafe/aur-minimal@0.9.0-beta.1`. Follow the [getting started guide](docs/public/en/getting-started/getting-started.md) to configure AUR. Use `./bin/pack` to build packages from source for development.

Before implementing consumer UI, read the [consumer integration guide](docs/public/en/getting-started/contracts/consumer-integration.md).

For AI-assisted integration, see the [AI integration guide](docs/public/en/getting-started/ai-integration.md) and [llms.txt](llms.txt).

## What is a theme?

A theme implements normalized presentation contracts with its own CSS and, where applicable, presentation components. It can specialize appearance and implemented ports without owning business state. Default provides the technical fallback; Alternative, Cyberpunk, Vintage HAL NR/1 and High Contrast provide other presentations. External themes follow the same public package contracts. Not every port supports complete structural replacement.

## Create a theme

Follow the [external theme guide](docs/public/en/themes/external-theme-guide.md) and [theme package contract](docs/public/en/themes/contracts/theme-package-v1.md). Use public Runtime exports and validate compatibility and accessibility.

## Contract and guide index

Consult the implemented limits of this beta.

- [Install and configure](docs/public/en/getting-started/getting-started.md)
- [Toolchain and dependencies](docs/public/en/getting-started/consumer-toolchain.md)
- [Public API and limitations](docs/public/en/reference/api-overview.md)
- [Create forms](docs/public/en/forms/form-quickstart.md)
- [Configure fields](docs/public/en/forms/field-configuration-guide.md)
- [Compose pages](docs/public/en/composition/manual-page-composition-guide.md)
- [Lists and grids](docs/public/en/composition/contracts/grid-composition.md)
- [List queries](docs/public/en/composition/contracts/list-query-presentation.md)
- [Pagination](docs/public/en/composition/contracts/list-pagination-presentation.md)
- [Document state](docs/public/en/forms/contracts/document-state.md)
- [Editor bindings](docs/public/en/forms/contracts/editor-bindings.md)
- [Validation](docs/public/en/forms/contracts/application-validation.md)
- [Actions](docs/public/en/composition/contracts/document-actions.md)
- [Menus](docs/public/en/navigation/contracts/menus.md)
- [Feedback](docs/public/en/feedback/feedback-presentation-specialization.md)
- [Action face specialization](docs/public/en/composition/action-presentation-specialization.md)
- [Navigation specialization](docs/public/en/navigation/navigation-presentation-specialization.md)
- [Language and locale](docs/public/en/internationalization/internationalization-guide.md)
- [Theme architecture](docs/public/en/themes/theme-presentation.md)
- [Presentation specialization](docs/public/en/themes/presentation-specialization-guide.md)
- [Common roles](docs/public/en/themes/contracts/common-presentation-roles.md)
- [Design tokens](docs/public/en/themes/contracts/design-tokens.md)
- [Semantic icons](docs/public/en/themes/contracts/semantic-icons.md)
- [External themes](docs/public/en/themes/external-theme-guide.md)
- [Theme package contract](docs/public/en/themes/contracts/theme-package-v1.md)
- [Distribution](docs/public/en/getting-started/contracts/aur-distribution.md)

## License

[Apache-2.0](LICENSE) · [Notices](NOTICE)
