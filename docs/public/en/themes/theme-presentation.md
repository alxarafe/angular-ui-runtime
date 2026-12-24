# Theme presentation architecture

This guide explains the presentation architecture of AUR 0.9.0-beta.1.
The specialized contracts linked below define the supported public interfaces
and their limits. A public component is not necessarily a replaceable presentation.

## Ownership and design principles

AUR owns reusable semantic UI behavior: document state, exact values, editing,
validation, selection, semantic actions and feedback. The application owns
business rules, authorization, routing, persistence and data/query policy.
Themes own appearance and composition through the implemented presentation ports.
They must not duplicate functional behavior or depend on another theme's private DOM.

Default is the implicit fallback root. Omitted optional overrides resolve through
the documented fallback rules; malformed configuration is rejected. There is no
arbitrary chain of theme parents. Normal provider and CSS configuration is required,
but Default needs no additional presentation customization.

Prefer common presentation definitions at the highest meaningful family boundary.
New members that adopt an existing public presentation family must inherit its
common definitions without requiring changes to existing themes. Define common
rules once at the family boundary; do not simulate family specialization by
enumerating individual components. Specialize only intentional differences.
Preserve stable identities, exact values,
accessible labels, focus and admitted events when changing presentation. Retained
projected views and retained editors have specific lifecycle guarantees; replacing
a renderer does not guarantee preservation of its private component state.

## Configuration and customization

The standard facade installs all five official themes; the minimal facade installs
Default and the runtime. Both expose the same provider. Installation, registration,
stylesheet loading and activation are separate operations. See the
[distribution contract](../getting-started/contracts/aur-distribution.md) and
[getting started guide](../getting-started/getting-started.md).

Use the [public design tokens](contracts/design-tokens.md) for CSS customization,
[common presentation roles](contracts/common-presentation-roles.md) for compatible
presentation families, and [family specialization](contracts/presentation-family-specialization.md)
for supported structural slots. A theme can supply compiled components through
public ports; it must not replace the semantic engine. A projecting frame does not
make the projected internal structure replaceable.

AUR provides programmatic reactive configuration of the active theme, language
and regional locale. No visible preferences panel is required. The application
chooses the available options, defaults, permissions and persistence. Live changes
must respect the documented lifecycle and state guarantees of the affected ports;
private state of a replaced renderer is not guaranteed to survive. See the
[internationalization contract](../internationalization/contracts/internationalization.md)
and [regional formatting contract](../internationalization/contracts/regional-formatting.md).

## Extension-point inventory

| Area | Authoritative contract |
| --- | --- |
| Shell, navigation and panel | [Structural composition](contracts/theme-composition-v1.md) |
| Fields and controlled editors | [Editor presentations](../forms/contracts/editor-presentations.md), [editor bindings](../forms/contracts/editor-bindings.md) |
| Optional controls | [Optional controls](contracts/optional-controls.md) |
| Presence | [Presence presentation](../forms/contracts/presence-presentation.md) |
| Typed menus | [Menus](../navigation/contracts/menus.md), [menu presentation](../navigation/contracts/menu-presentation.md) |
| Forms | [Form composition](../forms/contracts/form-composition.md) |
| Lists and detail grids | [Grid composition](../composition/contracts/grid-composition.md) |
| Actions | [Document actions](../composition/contracts/document-actions.md) |
| Feedback | [Messages](../feedback/contracts/feedback-messages-presentation.md), [summary](../feedback/contracts/feedback-summary-presentation.md) |
| Icons | [Semantic icons](contracts/semantic-icons.md) |
| Interaction policies | [Theme interaction policies](contracts/theme-interaction-policies.md) |
| Language and locale | [Internationalization](../internationalization/contracts/internationalization.md), [regional formatting](../internationalization/contracts/regional-formatting.md) |

## External theme conformance

Start with the [external theme authoring guide](external-theme-guide.md) and
[theme package contract](contracts/theme-package-v1.md). Test the installed
package with the public interfaces, including keyboard interaction, accessibility,
exact values and retained state. Registry admission and compilation alone do not
certify arbitrary external implementations or complete accessibility conformance.

The official themes demonstrate different visual presentations of the same semantic
behavior. Default is the light business reference, Alternative its dark counterpart,
High Contrast reinforces visual accessibility, and Cyberpunk and HAL NR/1 demonstrate
alternative presentation identities. Consumers must not repair official themes with
private selectors or duplicate existing AUR semantic capabilities.

For the historical architectural decisions and earlier roadmap, see the
[pre-consolidation architecture (historical repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/architecture/theme-presentation.md).
