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
| Manually composed pages | Public `SemanticField`, `ThemeScope`, shell/navigation/panel outlets and editor/presence APIs. Standalone scalar and lossless fields and retained frames have selective installed evidence. The internal `FormFieldOutlet` remains private. Combined manual/mixed/automatic consumer acceptance, optional controls and live configuration continuity remain pending. |
| Theme, language and locale continuity | Reactive configuration is implemented; see [internationalization](../contracts/internationalization.md) and [regional formatting](../contracts/regional-formatting.md). Combined automatic/mixed/manual page acceptance across navigation and live configuration changes remains pending. |
| Password entry | Public `PasswordField` uses an ephemeral native input and separate value-free theme artifact. Selective installed tests cover masking, retention and explicit consumption. Production authentication and the proposed URP secret profile remain separate. Never treat secrets as ordinary persisted document values or expose them in diagnostics. |

## Standalone field source audit (historical 001A baseline)

The following records the original gap before `SemanticField`, `PasswordField`
and `ThemeScope` were introduced. Use the current capability table and the
[manual page guide](../manual-page-composition-guide.md) for implemented APIs.

The existing field host is `FormFieldOutlet` (`form/form-outlets.ts`, selector
`aur-form-field`). It is shared by form composition, detail-grid cells and the
list-query presentation. It has no dependency on a parent `FormComposition`
instance, but is not exported by `public-api.ts`. Its public-looking inputs are
not yet a standalone consumer contract. In particular, `presentationOnly` is an
internal list-query mode, and catalogue exclusion is handled upstream.

The host already routes scalar, lossless, paged selector and optional-control
editing through `ScalarEditor`, `DocumentInput`, `ChoiceSelector` and
`DocumentControl`. It owns event admission, editing lifetime, focus restoration,
touch observation, help and feedback projection. The existing public
`FieldRendererContext`, `FormFieldDefinition`, typed paths, field event types and
`createEditorBindingIdentity` provide building blocks for controlled manual use.
Validation, data ownership and persistence remain outside the field host.

`composeForm` validates catalogue identities, typed paths, renderer selection and
exclusion; `validateFormContexts` validates renderer identity, label, exact scalar
value, permission flags, help and uniqueness. A standalone public boundary must
retain applicable per-field admission without requiring a whole form or inventing
a second editor engine. Cross-field identity uniqueness and application layout
remain the responsibility of the manual owner. Excluded fields must not become
editable merely by bypassing composition. The list-query mode and private
renderer attachment/lifecycle mechanisms should not become consumer APIs by
accident.

The preferred implementation direction, subject to review, is a thin public
semantic field boundary over the existing shared host, reusing existing contracts
and checks. Do not copy the host's dispatch, focus, feedback or observation code.
Direct fields must support ordinary controlled values without a document session,
and explicitly opted-in lossless values without conflating the scalar and edit
channels. Applications own their values, interaction state, typed identity and
business validation; AUR owns admission and semantic presentation.

At the 001A audit baseline, password entry was a separate pending boundary. Neither `ThemeArtifact` nor
`EDITOR_KEYS` includes a password entry, and the proposed URP secret profile is
not an implemented contract. Masking alone is insufficient: do not route secrets
through ordinary document state, generic field edit diagnostics or persistence.
Define the local ephemeral value and submission boundary before implementation;
manual login does not authorize implementation of the URP protocol or production
authentication.

Acceptance must exercise the installed public package without `FormComposition`
or ARP, including controlled scalar and lossless values, optional controls,
selector paging, permissions, identity retirement, focus and feedback across live
theme/language/locale changes. Existing form/grid/list-query and editor suites
remain mandatory. The source audit does not establish standalone browser or
package acceptance, and does not close any pending work below.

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

## CTR-09 contract review (2026-12-16)

Source review base: `8a7669173ad773659bf094f6b0e7139821ce110b` (PR #120).
The [integrity checkpoint](../qa/aur-pre-beta-contract-first.md#ctr-07-and-ctr-08-integrity-checkpoint-2026-12-16)
records the preceding scoped corrections. The public composition building blocks
are present. The root editing identity is supplied by the document adapter;
consumer examples must bind it explicitly. The updated
[manual page guide](../manual-page-composition-guide.md) and
[editor bindings contract](../contracts/editor-bindings.md) document this wiring.
This review is not an installed-package or independent consumer execution.

Keep the following combined acceptance scenarios traceable to the three pending
items above. Selective historical evidence is not a substitute for the combined
scenario. All rows remain pending combined acceptance at this review:

| Scenario | Required observable evidence | Pending manual or consumer work |
| --- | --- | --- |
| Automatic controlled form and document form | Exact scalar/lossless channels, current context and root identity, validation and submit admission | Runnable independent consumer form and field-configuration examples |
| Mixed form with retained `FormSlot` content | One retained template, current read-only state, ordinary application content and public field bindings, no nested native form | Verify the documented slot example in the combined consumer |
| Independent manual field and optional control | Exact values and lossless drafts, selector paging, optional-control resolution, disabled/read-only/exclusion, replacement identity, focus and feedback | Manual optional-control registration, request and event example; verify through public packages |
| Manual password and settings | Separate ephemeral secret handling; ordinary settings channels; no secret in document state or diagnostics | Verify the manual examples; keep authentication policy outside AUR |
| Cross-mode navigation and live configuration | All three page kinds in one consumer; all five official themes, independent language and locale, retained drafts for mounted views, current admission and focus | Combined consumer example and verification report; Showcase scenario review |
| Current ownership regressions | Actual component-generated scalar/lossless/paging/touched intents, stale parent bindings, removed rows, document replacement, legitimate current interaction | Installed browser coverage beyond direct admission-callback tests; document verified limits |

Use a disposable installed-package consumer and the existing QA infrastructure;
keep Showcase separate and use only its public package dependencies. Do not copy
private runtime code, change official themes from the consumer or implement ARP
for these checks. If a capability is missing or incomplete, retain its pending
entry and manual obligation; classify the concrete gap before choosing an
implementation or issue. Do not close `MANUAL-COMPOSITION`,
`SHOWCASE-MANUAL-PAGES` or `MANUAL-ACCEPTANCE` on the basis of this source review.

### 001B candidate implementation

`SemanticField` (`aur-field`) exposes independent semantic field composition with
shared field definition/context admission and the existing internal field host.
The public inputs, channels, ownership and limits are documented in
[form composition](../contracts/form-composition.md#independent-semantic-fields-aur-manual-composition-001b).
Unit and installed-package browser probes accompany the change. Acceptance is
pending execution; the remaining optional-control, password, combined live
configuration and independent consumer acceptance work is not closed by this
candidate.

### 001C candidate implementation

`PasswordField` (`aur-password-field`) introduces an independent, native password
surface. The [password field contract](../contracts/password-field.md) defines
explicit ephemeral consumption, clearing, accessibility, theme-token styling and
security limits. No password value enters the ordinary field/editor/document
contracts. 001C-fix01 adds a dedicated `field.PASSWORD` artifact with a value-free
presentation context and retained native input. 001C-fix02 preserves the official
CSS-only package boundary for Alternative and High Contrast; both use Default
for PASSWORD without duplicating its component. The first
AUR-FIELD-PRESENTATION-COMMON-001 candidate also removes Cyberpunk and Vintage's
unnecessary password overrides and applies their existing visual characteristics
through the [common presentation roles](../contracts/common-presentation-roles.md).
The independent override capability is retained. The original ordinary-field visual
gallery remains a fixed regression fixture; separate installed-package password
probes produce new empty-field captures for human review. Installed-package
acceptance is pending execution. Production authentication and the URP secret
profile remain separate work.

### 001G1B candidate manual theme boundary

`ThemeScope` is an optional public component for application-authored content
that requires the active palette but not a full page shell. For example:

```html
<aur-theme-scope>
    <aur-field [field]="field" [context]="context" />
    <aur-password-field inputId="secret" label="Password" />
</aur-theme-scope>
```

Import the corresponding public components and use the application's existing
AUR provider configuration. The scope shares the injected theme selection and
retains projected views; it neither provides a new theme service nor supplies
application-specific layout or authentication. See the [common presentation
roles](../contracts/common-presentation-roles.md#independent-theme-boundary-001g1b-candidate)
for palette precedence and the limits of this candidate. Installed APF
acceptance and the actual consumer manual pages remain required.

### Optional field frame specialization (001G2B candidate)

Import `provideFieldFrame` from `@alxarafe/aur` (or `@alxarafe/ui-runtime` for
an advanced consumer). A component may optionally declare:

```ts
providers: [provideFieldFrame({ instances: { customer_name: CustomerNameFrame } })];
```

The frame is a standalone component with one catch-all content projection. The
field itself uses its existing identity, value contract and event channels. No
new theme or field registration is needed. When no local provider or theme
specialization is declared, there is no additional frame element. For common
and type specialization and exact identity precedence, see the
[family specialization contract](../contracts/presentation-family-specialization.md).
This increment concerns the retained outer frame only. Subsequent independent
slots and the controlled editor family are described in the current family
contract. Selective installed browser evidence through 001G4A covers manual
fields, password, direct selectors, retained frames and typed editor selection.
The combined application acceptance and final complete check remain open.
