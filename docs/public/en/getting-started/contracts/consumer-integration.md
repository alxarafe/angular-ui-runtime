# AUR consumer integration guide

Start here before writing any application UI, whether you are a developer or an
AI coding agent. AUR is a semantic UI runtime with normalized presentation
contracts and independently packaged themes. It is not a collection of CSS
snippets or a backend framework.

## Mandatory integration rules

- Identify the semantic purpose of every UI surface before implementing it.
  Consult the corresponding public contract in the table below. Use its
  supported API rather than recreating an existing control or behavior. A
  native control is not a substitute for an applicable semantic AUR control.
- AUR owns reusable UI semantics, field types, interaction and presentation
  contracts. Each theme owns its CSS and supported presentation artifacts.
  The consumer owns business data, authorization, transport, routing, persistence
  and application policy. Do not transfer these responsibilities to a theme.
- Do not hardcode HTML or CSS to reproduce AUR fields, actions, menus, grids or
  other existing presentations. Native markup is permitted where a public
  contract explicitly supports it, including public presentation roles and
  application-owned projection content. This is not permission to copy private
  DOM or invent a parallel control system.
- Use the same consumer markup and semantic definitions across themes. Do not
  branch on theme identity or override field geometry, colors, focus or control
  chrome to repair an official theme. Application-specific content and layout
  remain the consumer's responsibility within the supported composition ports.
- If a public contract is missing, ambiguous or insufficient, report the gap
  with a minimal reproduction and expected behavior. Do not silently substitute
  private APIs, undocumented selectors or local presentation workarounds.
- Use documentation matching the installed package version. Historical notes,
  candidate contracts and roadmap targets are not proof of released capability.

## Installation and theme activation

Follow the [installation guide](../getting-started.md) and
[distribution contract](aur-distribution.md) for the standard or Default-only
facade. For local candidates, retain the kit documentation revision and use
the exact archives from that kit.
Register the provider, load the CSS of Default and each additional registered
theme, and activate the desired theme through the public runtime. Keep the UI
inside the active theme scope. Installation and registration alone do not load
CSS or automatically style arbitrary HTML.

The five official themes are Default, Alternative, Cyberpunk, Vintage and High
Contrast. Each implements the shared presentation contracts with its own
visual identity. Common geometry and states must remain coherent within each
theme; intentional semantic or structural differences are allowed by contract.

## Choose the contract before implementing

| I need to... | Start with |
| --- | --- |
| Compose typed fields, forms, sections or tabs | [Form composition](../../forms/contracts/form-composition.md) |
| Bind values, editing state and validation | [Editor bindings](../../forms/contracts/editor-bindings.md), [document state](../../forms/contracts/document-state.md), [document validation](../../forms/contracts/document-validation.md) |
| Present a password field | [Password field](../../forms/contracts/password-field.md) |
| Select a value from paged choices | [Choice selector](../../forms/contracts/choice-selector.md) |
| Present a standalone search field or ordinary native action | [Common presentation roles](../../themes/contracts/common-presentation-roles.md) |
| Compose a list or detail grid | [Grid composition](../../composition/contracts/grid-composition.md) |
| Present list query and pagination controls | [List query](../../composition/contracts/list-query-presentation.md), [pagination](../../composition/contracts/list-pagination-presentation.md) |
| Declare business actions | [Document actions](../../composition/contracts/document-actions.md) |
| Compose navigation | [Menus](../../navigation/contracts/menus.md), [menu presentation](../../navigation/contracts/menu-presentation.md) |
| Present feedback | [Feedback messages](../../feedback/contracts/feedback-messages-presentation.md), [feedback summary](../../feedback/contracts/feedback-summary-presentation.md) |
| Represent exact numbers, dates and regional values | [Scalar validation](../../forms/contracts/scalar-validation.md), [regional formatting](../../internationalization/contracts/regional-formatting.md) |
| Change language or locale | [Internationalization](../../internationalization/contracts/internationalization.md) |
| Use semantic icons | [Semantic icons](../../themes/contracts/semantic-icons.md) |
| Extend a control through a supported extension point | [Optional controls](../../themes/contracts/optional-controls.md), [editor presentations](../../forms/contracts/editor-presentations.md) |
| Author or specialize a theme | [Theme package contract](../../themes/contracts/theme-package-v1.md), [design tokens](../../themes/contracts/design-tokens.md), [presentation families](../../themes/contracts/presentation-family-specialization.md) |

Read the relevant contract, including its limitations, before selecting an API.
For a complete example see the [independent consumer](https://github.com/alxarafe/angular-ui-runtime/tree/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/);
its prerelease verification procedure is not a claim of current registry acceptance.

The independent consumer example is repository-only; if absent from a kit,
consult the recorded documentation revision.

## Consumer acceptance checklist

Before accepting a screen, verify that its controls use documented public APIs
or roles, no private presentation dependencies or local repairs exist, and
switching themes preserves business behavior, values, focus and accessibility.
Check geometry, labels, disabled states and responsive layout across the five
official themes. A visual mismatch must be investigated at the responsible
contract boundary, not hidden with consumer CSS.

For AI agents, identify the contracts used in the implementation report and
explicitly list unresolved gaps. Do not infer an API from its name or treat a
successful compilation as proof of presentation conformance.
