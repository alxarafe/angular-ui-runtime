# Automatic, mixed and manual application pages — capability and pending acceptance

This record preserves the architectural requirement independently of the action
contract work. It records capability status and future acceptance work, not an
authorization to expand the current release scope.

## Existing architectural requirement

AUR is a reusable Angular UI runtime, not an ARP-dependent application generator.
One application must be able to combine declaratively generated screens, mixed
screens with application-owned extensions, and manually authored Angular pages.
ARP is an optional producer; routing, authorization, business rules and persistence
remain consumer-owned. See [URP architecture (design proposal)](../proposals/urp/01-principios-y-arquitectura.md),
[UI runtime contract](../contracts/ui-runtime-v1.md) and [working agreement](../../AGENTS.md).
The neutral URP protocol and its ARP adapter remain separate integration work.

## Source and contract review

| Capability | Current evidence and remaining work |
| --- | --- |
| Declarative forms and lists without an ARP dependency | Public `FormComposition`, `composeForm`, `ListGrid`, document contracts and consumer-owned inputs/outputs. Implemented primitives; generated ARP/URP integration is separate. |
| Mixed declarative and application-authored content | Public `FormSlot` with retained local templates; see [form composition](../contracts/form-composition.md). Implemented form extension mechanism. |
| Manually composed pages | Public `ThemeShellOutlet`, `ThemeNavigationOutlet`, `ThemePanelOutlet`, editor/presence outlets, icon and formatting APIs exist. The form-owned `FormFieldOutlet` is not a public export; the lower-level editor/presence ports do not establish an equivalent standalone semantic field with its complete lifecycle, validation and feedback. That public composition gap and its acceptance remain pending; audit before adding APIs. |
| Theme, language and locale continuity | Reactive configuration is implemented; see [internationalization](../contracts/internationalization.md) and [regional formatting](../contracts/regional-formatting.md). Combined automatic/mixed/manual page acceptance across navigation and live configuration changes remains pending. |
| Password entry | A secure password profile is anticipated in the [URP plan](../proposals/urp/07-plan-de-implementacion.md). The inspected runtime public entry point contains no dedicated password control export; safe manual password entry remains pending. Verify before implementation; do not treat secrets as ordinary persisted document values or expose them in diagnostics. |

## Pending work (tracked together)

- **MANUAL-COMPOSITION:** verify and document the public consumer composition path
  for manual and mixed pages, including independently usable semantic controls,
  optional controls, keyboard/focus, feedback, and theme/language/locale continuity.
  Record missing or partial capabilities explicitly and implement reusable gaps
  only in their owning AUR package after authorization. Do not copy private outlets,
  renderers or CSS into a consumer. The optional-controls contract itself records
  pending manual-use acceptance.
- **SHOWCASE-MANUAL-PAGES:** in the separate Showcase consumer, demonstrate the
  coexistence of automatic, mixed and manual pages. The newly requested demo cases
  are login, simulated logout and About; these are acceptance examples, not newly
  inferred historical requirements. Use installed public packages and all official
  themes without overrides. Keep authentication simulation, navigation and content
  application-owned; this is not a production authentication implementation.
- **MANUAL-ACCEPTANCE:** provide installed-APF and independent consumer evidence
  for both direct and declarative composition without ARP, live changes to themes,
  language and locale, navigation between page kinds, accessibility fundamentals,
  and the absence of private imports or official-theme modifications. Record any
  unsupported control or missing lifecycle integration in this register until closed.

The review establishes the documented requirement and the above public building
blocks; it does not claim that every standalone field is usable or that Showcase
already provides the complete scenario. Showcase source and installed package
acceptance must be checked separately. Do not remove pending entries solely because
an API name or a design proposal exists.
