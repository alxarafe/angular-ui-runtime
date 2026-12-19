# Theme presentation architecture

This is the permanent architectural reference for AUR presentation work
(AUR-THEME-DOCS-001). It consolidates the approved direction without introducing
APIs, changing runtime behavior, approving visual designs or authorizing publication.
The original inspected baseline is `9509fb2a5551ec4ac808814960ae2341c8edee39`.
AUR-10 refreshes implementation status against source commit
`4082f179fb81a6dbc07454c73d1aaa05b04f8b01`; it does not replace the original
architectural decisions or certify a new runtime build.

AUR-THEME-DESIGN-001 and AUR-THEME-DESIGN-002 were earlier conversational audits;
there are no corresponding report files in this repository. This document does
not reconstruct their wording or attribute additional findings to them. Its
approved decisions come from the AUR-THEME-DOCS-001 brief; implementation claims
are checked against the public exports, implementation and specialized contracts.

## Contents

1. [Status and authority](#status-and-authority)
2. [Implemented foundation](#implemented-foundation)
3. [Approved architectural principles](#approved-architectural-principles)
4. [Behavior and presentation ownership](#behavior-and-presentation-ownership)
5. [Editing and presence](#editing-and-presence)
6. [Reusable presentations](#reusable-presentations)
7. [Semantic iconography](#semantic-iconography)
8. [Extension-point inventory](#extension-point-inventory)
9. [Official theme identities](#official-theme-identities)
10. [Accessibility](#accessibility)
11. [External theme conformance](#external-theme-conformance)
12. [Roadmap](#roadmap)
13. [Deferred decisions](#deferred-decisions)
14. [Maintenance and evidence](#maintenance-and-evidence)

## Status and authority

Four kinds of statements must remain distinguishable:

- **Implemented:** available in the inspected code through existing public exports.
- **Approved direction:** a requirement for future design and implementation, not
  a claim that the necessary public port exists today.
- **Illustrative proposal:** an example to explore, not an approved API or design.
- **Pending:** work whose implementation or acceptance evidence is incomplete.

The specialized contracts linked below remain authoritative for their current
types, algorithms, domains, lifecycle guarantees and compatibility rules. This
document governs their architectural evolution; it does not silently revise them.
Future tasks must explicitly identify any contract changes and obtain their own
scope and acceptance. A roadmap identifier is not implementation authorization.

## Common presentation inheritance

The AUR-FIELD-PRESENTATION-COMMON-001 candidate introduces a shallow, public
[common presentation role contract](../contracts/common-presentation-roles.md).
It replaces enumerations of existing control-bearing components with common roles,
and makes password presentation inherit the ordinary input appearance. It does
not change artifact resolution, functional editor contracts or the theme package
ownership boundary. Acceptance of the candidate requires the installed-package
and visual regression checks. Further presentation families are explicitly
pending; this is not a claim that every private presentation dependency has been
removed.

## Implemented foundation

### Registration and independent resolution

[`ThemeDefinition` and `RegisteredThemeDefinition`](../../projects/ui-runtime/src/theme/theme-definition.ts)
provide the input and normalized read contracts. A non-default input needs only
`id` and `cssClass`; `overrides`, `components`, `controls`, `icons` and `editors` are optional.
`RegisteredThemeDefinition` exposes detached, frozen maps for all five collections.
Valid omissions are silent. Supplied malformed collections, invalid identities,
duplicate theme IDs and invalid component contracts are rejected explicitly.

[`ThemeRegistry`, `ThemeService` and `ThemeResolver`](../../projects/ui-runtime/src/theme/theme-runtime.ts)
validate registration, expose reactive theme selection and resolve artifacts.
Default must supply all fifteen base artifacts: shell, navigation, panel, the
eleven ordinary field types and the dedicated `field.PASSWORD` presentation.
The latter projects a retained native input with no credential in its context;
see [password field](../contracts/password-field.md). Each omitted artifact resolves directly to Default, independently
of other overrides. There is no arbitrary theme-parent chain. Unknown activation
returns `false` and selects Default; `require` and invalid resolution requests
throw. This existing activation policy is distinct from malformed registration.

The separate `components` map supplies `form`, `listGrid` and `detailGrid` frames:
active override, then Default override, then the runtime's neutral default frame.
Frames receive the narrow presentation context and project host-owned content.
That final frame fallback is not another theme inheritance root. PRESENCE-001A–C
add optional `presence` resolution and a controlled, non-projecting outlet with
neutral fallback, used by DocumentInput and its existing callers; see
[presence presentation](../contracts/presence-presentation.md).

See [structural composition](../contracts/theme-composition-v1.md) and
[form composition](../contracts/form-composition.md) for precise obligations.

### Optional controls

Control definitions are separately registered only when needed. Theme renderers
advertise compatible semantic domains and, where applicable, instance capabilities.
Resolution checks ordered alternatives in the active theme before compatible
Default representations. Unknown controls, semantic mismatches, malformed requests
and unavailable compatible representations follow explicit failure rules; no base
field artifact is silently substituted or exact value coerced.

The lossless optional-control adapter has its own documented neutral representation
for valid requests with no compatible scalar renderer. It does not redefine the
resolver's failure contract. Preserve existing controls, domains, capability
negotiation and alternative ordering; see [optional controls](../contracts/optional-controls.md),
[choice selection](../contracts/choice-selector.md) and
[editor bindings](../contracts/editor-bindings.md).

### Distribution and configuration

The normal distribution is the private APF facade `@alxarafe/aur`.
`provideAur()` supplies the packaged complete Default and delegates to the existing
theme runtime. It accepts optional themes/controls, is configured once per
EnvironmentInjector and supports independent parent/child configurations.
Do not combine it with another `provideThemeRuntime` configuration in that injector.

The advanced public `provideThemeRuntime` route remains available: callers supply
a complete `default` definition explicitly. The runtime package itself does not
depend on a visual theme. This advanced ability to provide a complete Default
does not make the packaged Default optional in the normal facade distribution.

There are seven private packages: facade, runtime and five official theme packages.
Default remains independent; additional themes are separately installable and
do not depend on one another. Angular remains a peer where required. Consumers
use APF public exports, never repository-private imports. Installation does not
configure Angular, load CSS or render an application screen. Stylesheet loading
is explicit: Default/facade CSS, additional theme CSS, consumer CSS.
See [distribution](../contracts/aur-distribution.md),
[theme packages](../contracts/theme-package-v1.md) and
[getting started](../getting-started.md).

### CSS tokens, compatibility and scopes

The implemented public catalog has **54 optional `--aur-*` properties**:
8 color, 13 typography, 11 spacing, 6 geometry, 9 state, 2 feedback and 5 control
tokens. The [design-token contract](../contracts/design-tokens.md) owns the full
catalog, accepted values, contextual fallbacks and examples. Do not copy that
catalog into a second maintained source.

Tokens are consumed at the CSS property that needs them, with contextual fallbacks;
official component hosts do not declare public token defaults that mask inheritance.
Default can be customized directly through consumer CSS without registering a theme,
adding providers or declaring the complete catalog. Ancestor and per-instance
overrides, isolated components and separate visual scopes are supported. A
control-specific token precedes its general semantic fallback; a supplied semantic
token precedes the corresponding legacy input, even if the legacy input is lower
in the tree. Customization does not require `!important`.

The ten `--theme-*` palette variables remain compatible. Nine have historical
internal consumers; `--theme-on-accent` remains an external CSS input without an
invented internal filled-accent consumer. Declarations of the same legacy property
still obey ordinary CSS cascade: an optional official theme's local palette
declaration wins over a higher inherited legacy value. Override that property on
the active scope or lower, or use an inherited semantic token to cross those
palette defaults. Private `--_aur-*` captures/font values are not consumer contracts.

Tokens customize existing presentation, not arbitrary composition or behavior.
Official shells still contain their own structural/responsive selectors; token
consumers need not know Default's internal DOM. External shell components already
use public ports rather than reproducing that DOM.

### Internationalization

`AurI18n` provides reactive messages, English/Spanish official catalogs, consumer
catalogs and per-message fallback. Language and regional locale are independent;
exact regional formatting is a presentation operation, not a document conversion.
Consumer text and legacy strings remain literal unless explicitly described for
translation. Themes must preserve semantic identities and accessible labels when
language changes. There is no mandatory per-theme catalog declaration for a theme
that changes no messages. Consult [internationalization](../contracts/internationalization.md),
[regional formatting](../contracts/regional-formatting.md) and the
[consumer guide](../internationalization-guide.md).

## Approved architectural principles

### Zero configuration

Default must provide complete, usable presentation without customization. The
normal installation/provider/CSS setup is still required; zero configuration means
no additional theme-specific customization is necessary. A theme must declare no
components, controls, tokens or catalogs it does not need to modify. Valid omission
must not generate warnings; incorrect configuration must be rejected explicitly.
Do not turn silence on valid omission into silent acceptance of invalid inputs.

### Progressive customization

Three levels must coexist without duplicating functional behavior:

1. **CSS customization:** inherited tokens and consumer styles over Default or
   another existing presentation.
2. **Reusable presentation selection:** select/combine existing compatible
   representations rather than implementing each variant from scratch.
3. **External implementations:** replace supported presentation units using
   public contracts and consumer-owned components.

CSS customization and several partial component substitutions are implemented.
A comprehensive library of reusable variants and fully replaceable internal
presentations remain future work; current override maps are not proof of either.

### Structural independence and Default as root

A theme may change visual composition as well as color. No common theme DOM or
knowledge of Default internals may be required by a future public presentation
contract. Existing public shell/navigation/panel contracts demonstrate this
direction; they do not imply that every runtime component is already replaceable.

Default stays a separate mandatory package in the normal distribution and the
only implicit theme fallback root. Do not introduce arbitrary inheritance chains
between themes. Each omitted element must retain its default presentation;
reusable variants must not introduce a second functional engine or registry.

## Behavior and presentation ownership

**Approved direction:** the runtime retains ownership of document sessions, exact
values, drafts, validation, editing rules, functional navigation, selection,
intent/action semantics, semantic feedback and internationalization. Applications
continue to own authorization, routing, transport, persistence and business policy;
runtime ownership does not transfer those application responsibilities into AUR.

Presentations control appearance, distribution, visual composition, control/state
representation, iconography, visual organization of actions and responsive adaptation.
They must not duplicate validation algorithms, editing rules or business logic.
Changing presentation must not lose document content, emit duplicate intentions or
trigger spurious validation. Obsolete presentation events must be rejected where
they could affect a newer binding or editing lifetime.

Focus must ultimately be associated with stable functional field/path/row/action
identities and explicit public interaction contracts, not consumer knowledge of
private selectors. Preserve compatible caret state where the native control and
editing lifetime survive; do not promise implementation-specific popup/caret state
when a component is replaced.

**Current guarantees are narrower:** outlets retain application-owned projected
views across shell/panel replacement. Form/grid frames retain host-owned content.
Field and optional-control hosts implement scoped focus restoration and stale-output
guards in documented paths. Some reveal/focus logic still uses internal native
control lookup and retained DOM identities; there is no universal public functional
focus protocol for arbitrary third-party presentations. Theme-local component
state can be recreated when its type changes. These mechanisms and their limits
are specified in [structural composition](../contracts/theme-composition-v1.md),
[forms](../contracts/form-composition.md), [grids](../contracts/grid-composition.md)
and [editor bindings](../contracts/editor-bindings.md).

## Editing and presence

Editor and future presence ports must preserve absent, null, empty and present
values, raw text, incomplete/invalid drafts and exact lexical values during
editing. Never route exact numbers through inexact JavaScript numeric
representations as a visual convenience. Keep consumer permissions, functional
availability and presentation choice separate. Replacing a visual representation
must not remove operations, accessibility, semantic feedback or correction paths.

The lossless `EditingInput` channel remains distinct from scalar outputs and uses
the same `DocumentSession`. C2B2 connects the controlled value presentation port
to internal DocumentInput, DocumentControl, ChoiceSelector and scalar form routes.
Hosts still own projection, admission, renderer delegation, draft/presence
semantics and the single outward channel. ListGrid presentationOnly queries
retain the scalar artifact route. Replacing a base field artifact alone does not
replace the complete lossless composition.

Presence captions and explicit Unset/Set null/Empty text operations remain
host-owned semantically; there is no presence observation in the editor value
port. PRESENCE-001A–C provide separate registration, guarded outlet and host
integration without duplicating the state or validation engine. External
installed-APF replacement and complete acceptance remain pending in Unit D.
Native textarea newline handling can
normalize display CR/CRLF while retaining the exact session slot until an
explicit edit. Cross-implementation popup/caret preservation is not guaranteed.

See [editor bindings](../contracts/editor-bindings.md) and
[controlled editor presentations](../contracts/editor-presentations.md) for
current contracts. EDITOR-001B's [extraction QA boundary](../qa/editor-functional-extraction.md)
is historical groundwork, not the current limit of the implemented port.

## Reusable presentations

### Implemented controlled editor port (C1/C2A/C2B2)

C1 is approved with reference-checked opaque identities, pagination observation
protection, a complete official Default, omission-compatible legacy fallback,
preserved existing renderer precedence and explicit external conformance.

The approved optional `ThemeDefinition.editors` collection has eleven semantic
`field.*` keys plus `choice-selector` and `optional-control`. Several keys may
select the same reusable representation. Resolution uses the existing registry
and resolver: active entry, Default entry, then the runtime legacy presentation
for omissions. Omission is silent; malformed supplied entries reject. Official
Default supplies every entry. No second registry or arbitrary inheritance
chain is approved. The catalog and its components were **not implemented in C2A**.
The first C2B unit now implements this catalog, typed controlled ports, a complete
packaged Default catalog, a reusable neutral representation, role focus,
reconciliation and host-owned renderer attachment. C2B2 connects
existing document hosts and scalar form routes to these ports while retaining host-owned presence and renderer precedence. Its integration matrix and complete
Docker acceptance requirement are documented in the specialized contract. ListGrid presentationOnly queries
retain their scalar artifact route. See the
[controlled-port contract and acceptance boundary](../contracts/editor-presentations.md).

Stable functional hosts supply immutable typed surfaces for exact text,
multiline drafts, booleans, selection, native DATE/TIME assistants and already
admitted renderer delegation. Presentations report typed observations rather
than mutate sessions or manufacture EditingInput. Hosts own projection, admission,
restrictions, single-channel adaptation, identity and lifecycle. Existing scalar
artifacts, ENUM delegation, optional-control capabilities/alternative ordering and
ListGrid presentationOnly dispatch retain precedence. Neither options nor control
domains become validation rules.

The three identity layers are binding (functional life and target), mount
(implementation instance) and surface (observation meaning). Origin-captured edit
and page observations must pass all relevant current reference checks, independent
of ordinary value revisions. C2A implements private lifecycle infrastructure and
optional public binding identity propagation; see the detailed
[lifecycle contract](../contracts/editor-bindings.md#editing-identity-and-lifecycle-aur-theme-editor-001c2a).
It also provides an optional synchronous scalar-emission conformance declaration
to preserve existing chooser DOM without admitting untraceable queued work.

Presentation components provide explicit focus-by-role and visual
reconciliation operations. The host restores logical focus without stealing
it, retains compatible caret on surviving controls and forces rejected observations
back to the current visual projection even when context values did not change.
Cross-component popup/caret transfer is not guaranteed. Public focus and
reconciliation operations and generic surface rendering are connected in the
C2B2 integration through the controlled outlet and form/keyed grid reveal.
Complete Docker acceptance verifies C1 integration; exhaustive external
presentation conformance remains EDITOR-001D. C2A lifetime guards
continue to protect delegated scalar outputs.

Value editing includes draft correction and choice pagination. Hosts own presence
classification and explicit Unset/Set null/Empty text intents; their representation
is independently replaceable through the PRESENCE-001A–C port. Selecting a declared
null/empty domain value remains a value edit. Unit D remains the external
replacement and acceptance milestone.

The reusable neutral editor representation is selectable through public APF
exports. A wider library of reusable choices remains an approved future goal;
CSS/token customization remains the first level. External
presentations must explicitly demonstrate exact data/draft retention, restrictions,
single-channel intents, obsolete edit/page rejection, focus/reconciliation,
accessible naming/feedback and cleanup. Registration checks cannot certify those
behaviors. No visual redesign or external conformance certification follows from
this lifecycle infrastructure.

**Approved direction:** provide compatible reusable choices that a theme can
select without writing new components. Preserve existing controls and domains.
**Illustrative proposals only:** checkbox/switch/segmented controls; explicit,
compact or grouped presence states; side/horizontal/hierarchical navigation;
horizontal/vertical tabs; groups/cards; table/list/editable-card collections; and
alternative feedback arrangements. These examples approve neither component names,
configuration keys, token additions nor definitive APIs. Availability depends on
the future public ports and separate acceptance tasks.

## Semantic iconography

**Implemented by AUR-THEME-ICONS-001:** an optional static `icons` collection in
the existing ThemeRegistry, `ThemeResolver.resolveIcon` and standalone `AurIcon`.
Default supplies all 53 official identifiers through original reference SVGs;
other themes inherit missing entries independently. Qualified external names and
trusted standalone rendering components support different technologies through one
context/output contract. Normal facade usage needs no extra icon provider.

See [semantic iconography](../contracts/semantic-icons.md) for the authoritative
catalog, identifier grammar, APIs, explicit errors, readonly snapshots, direct
facade overrides, accessibility and bounded resource-failure fallback. Legacy
custom Defaults can omit icons for existing capabilities; adopting icon consumption
requires a complete Default icon catalog. The runtime has no Default dependency.

This is infrastructure and a functional reference collection, not a final visual
identity. Existing editor, presence, menu, action, form, grid and feedback templates
remain unchanged and textual; no icon metadata or new composition ports are added.
Integration into those surfaces and the approved redesigns remain future tasks.
Labels are independent of graphics; no unsafe markup or compulsory icon library is
introduced. External component security/behavior and all resource failures cannot
be proved by reflection alone; the specialized contract documents these limits.

## Extension-point inventory

“Public component” and “public replaceable presentation” are different claims.
In particular, a frame around projected content cannot replace its internal layout.

| Area                       | Implemented public boundary                                                                           | Current limit and future objective                                                                                                                           |
| -------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Shell, navigation, panel   | Fourteen-artifact registry includes these three structural ports and public outlets                   | Own structures are possible with their projection/event obligations; complete end-to-end theme conformance is still pending                                  |
| Editors | Eleven field artifacts, optional controls and thirteen controlled editor keys; public outlet, neutral representation and Default catalog | Value/draft composition is replaceable in migrated routes; host-owned presence and ListGrid presentationOnly remain outside this port. Exhaustive external conformance remains EDITOR-001D. |
| Presence states | Public `components.presence`, guarded outlet and integrated host projection (Units A–C) | Independent presence representation; external installed-APF conformance and complete acceptance remain pending (Unit D). |
| Typed menus | Definitions, placement, selection/link-activation ports and shell contributions | Menu tree/items and overflow remain runtime-owned; legacy navigation override does not replace typed menu surfaces. |
| Actions | ContextAction and actionSelected; independent `components.formActions` for form action groups | Controlled root/tab/section presentations implemented; external acceptance pending FORM-001F. Shared cross-host action presentation remains pending. |
| Forms                      | Public `FormComposition`, definitions/layouts/events, `FormSlot` and `components.form` frame          | Independent retained body and action/tab/section/group ports; external and combined acceptance pending FORM-001E/F                                                   |
| Groups, tabs, sections     | Public layout/view-state descriptions and interaction/reveal behavior                                 | Independent retained group/section/tab ports implemented; external acceptance pending FORM-001F                                                   |
| ListGrid | Independent `listQuery`, `listGridBody` and `listPagination` ports, controlled selection/range/paging/query and projecting frame | External query, body and pager can be composed independently; runtime owns order, selection, admission and exact values. Data policy and full external conformance remain separate. |
| DetailGrid | Independent `detailGridBody`, `detailRowActions` and `detailCollectionActions` ports, keyed editing/reveal and projecting frame | External body uses retained cell and row-action placements; runtime owns typed identity, exact drafts, validation feedback and reveal. Arbitrary external implementation conformance remains separate. |
| Passive feedback | Independent `feedbackMessages` port for field/selector, row, collection and residual operational messages | Runtime owns semantic text projection, visibility, accessible anchors and live-region policy. Field help and displays already owned by other ports remain separate. |
| FeedbackSummary | Independent `feedbackSummary` port and public semantic feedback/reveal/focus API; passive result uses `feedbackMessages` | Runtime owns typed paths, action admission, busy state, navigation and actual focus; logical presentation focus and all announcements must preserve their contracts. Arbitrary external conformance remains separate. |
| Iconography                | Public AurIcon, static collections, typed semantic identities and active/Default resolution           | Reference collection implemented; integration into existing functional surfaces and final theme identities remain pending                                    |
| External theme conformance | Registry validation, public APF fixtures and partial composition/browser evidence                     | Not full behavioral/visual certification; progressively cover fully external presentations and their functional obligations                                  |

See [menus](../contracts/menus.md), [forms](../contracts/form-composition.md),
[grids](../contracts/grid-composition.md),
[passive feedback](../contracts/feedback-messages-presentation.md),
[interactive summary presentation](../contracts/feedback-summary-presentation.md)
and [summary/reveal behavior](../contracts/editor-bindings.md) before extending these
areas. Future replacement must preserve the capabilities of the replaced unit,
not merely approximate its appearance or hide unsupported operations.

### Evidence and acceptance boundary (AUR-10)

The runtime public entry point and facade exports, theme definition, editor
presentation types and list-port types establish the currently available API.
The [editor integration matrix](../contracts/editor-presentations.md#acceptance-and-pending-work)
records Node and installed-APF browser coverage; the repository contains the
editor-hosts, editor-ports, editor-lifecycle, editor-optional, selector and
editor-extraction browser suites. Menu, form, FormSlot and grid suites also exist.
This inventory review does not execute them or independently verify a successful
complete-check manifest for the current source. Apply the [verification policy](../qa/verification-policy.md)
when accepting a functional milestone.

APP-001B is an independently developed Showcase consumer with its own pinned
APF distribution and reported 58/58 desktop/mobile browser checks. Its residual
private CSS for table dimensions, typed navigation and form interiors, and its
isolated DOM row-identity test helper, illustrate the limits above. Consumer
acceptance is not acceptance of current AUR source or arbitrary external themes.
Do not treat consumer workarounds as public contracts.

## Official theme identities

The following are **approved future redesign directions**, not descriptions of
completed redesigns or approval of concrete visuals. Each of the five official
themes requires separate human approval of its visual proposal before implementation.

| Theme         | Future identity                                                                                                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default       | Professional, productive, functional ERP presentation, with lateral navigation and everyday work-oriented organization; the shared library remains independent of ERP business logic                                 |
| Alternative   | Dark equivalent of Default, using the same presentations and interaction contracts; only the scoped dark palette differs                                                                                                                      |
| Cyberpunk     | Retrofuturistic computing as imagined in the 1980s/1990s: CRT displays, electronic panels, pronounced geometry and luminous elements; neither a contemporary operations center nor a historical desktop reproduction |
| Vintage       | Classic 1980s/1990s desktop computing: traditional menus, toolbars, relief and period control aesthetics; clearly distinct from Cyberpunk                                                                            |
| High Contrast | Reinforced accessibility, legibility, visible focus, contrast and clear interaction; more than color inversion                                                                                                       |
| Custom        | An external demonstration of independent customization/extensibility; not a sixth mandatory distributed official theme                                                                                               |

At the historical extraction baseline, Default supplied all fourteen artifacts;
Alternative replaced BOOLEAN; Cyberpunk supplied its own shell/panel; Vintage
was CSS-only; High Contrast replaced its panel and supplied scoped styles.
The current Alternative review replaces its former BOOLEAN override with a
CSS-only definition. The scalar checkbox uses Default; explicit null and absent
edits use the standard document presence contract. This supersedes the earlier
SaaS redesign proposal without introducing a new runtime capability.

The High Contrast review removes its panel override and shares all Default
presentations. Its scoped palette and public tokens reinforce text legibility,
control boundaries, keyboard focus and native state cues. For 0.9, sampled
text contrast targets 7:1, with 200% root text enlargement, narrow reflow and
forced-colors checks. These targets do not establish accessibility conformance.

## Accessibility

**Design objective:** WCAG 2.2 AA. Future presentations must address contrast,
keyboard operation, focus visibility/order/restoration, accessible names/labels,
reflow, zoom, interactive target sizes and forced colors. States must not rely on
color alone. Consumer labels and semantic feedback remain available independently
of icons and decorative effects. Density options must not indiscriminately shrink
targets or remove focus indicators.

**Existing checks:** installed-APF Chromium desktop/mobile scenarios cover selected
keyboard/focus behavior, text/control contrast, 320 CSS pixel reflow, enlarged root
text, independently controlled minimum heights and forced-colors adjustment.
The token [contract](../contracts/design-tokens.md) and
[QA procedure](../qa/design-tokens.md) record the scope and historical border/target
limitations. [Accessibility acceptance](../qa/theme-accessibility-acceptance.md)
records the corrected sampled control boundaries and independent navigation styling.
Enlarged text/reflow samples are not exhaustive browser zoom testing.

**No certification claim:** passing current automated checks or naming a theme
High Contrast does not establish full WCAG conformity. Consumer palettes, external
controls, assistive technology, browsers, states and concrete visual designs need
their own acceptance. Future accessibility work must distinguish measured evidence,
manual review and any independently established normative conformance.

## External theme conformance

All scenarios must preserve runtime behavior for the capabilities they use;
permission enforcement, exact values, valid editing operations, semantic feedback,
single-channel intents and accessible interaction cannot disappear with a visual
substitution. Pure rendering/theme/language changes must not edit documents or
invent validation runs. Tests must exercise behavior as well as CSS declarations.

| Scenario                                | Existing basis and remaining acceptance                                                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. Default without customization        | Complete Default and normal facade setup are implemented; no extra token/control/catalog configuration                                                          |
| B. Direct Default CSS customization     | Implemented inherited tokens and local overrides without registering another theme                                                                              |
| C. External CSS-only theme              | Implemented minimal id/cssClass definition and independent per-artifact Default fallback                                                                        |
| D. One renderer replacement             | Implemented scalar artifact/compatible optional-control cases; does not imply replacement of every lossless editor                                              |
| E. One navigation structure replacement | Public navigation artifact supports external implementations subject to native-link/intent/accessibility obligations                                            |
| F. Combined partial replacements        | Existing independent artifacts and frames can be combined; host-owned document/view guarantees and component-local state limits still apply                     |
| G. Entirely own external presentation   | Verified complete external registry and mounted public-port probes; technical Default registration and semantic runtime hosts remain |

Registry admission verifies specific structural contracts, not every behavioral or
accessibility obligation of arbitrary external implementations. Do not certify G
from an external shell fixture or a projected wrapper alone. See the
[final CONFORMANCE-001 acceptance](../qa/theme-conformance-acceptance.md)
for measured installed-APF coverage and remaining limits.

## Roadmap

Completed foundations:

- **AUR-THEME-BASE-001:** minimal theme definitions, normalized registered reads
  and progressive independent resolution using the existing ports.
- **AUR-THEME-PACKAGING-001:** normal facade distribution and separate public APF
  packages; installation and verification do not constitute public publication.
- **AUR-THEME-TOKENS-001:** the 48 optional semantic tokens, legacy compatibility
  and contextual fallback-at-consumption model.
- **AUR-THEME-ICONS-001:** static icon collections, public consumer, complete
  Default reference drawings and independent semantic fallback; no existing
  functional-surface integration or final theme redesign.

- **AUR-THEME-EDITOR-001 through C2B2:** controlled editor catalog, outlets and
  host integration implemented. Full acceptance evidence is governed by the
  specialized contract; exhaustive external conformance is still pending.

- **AUR-THEME-GRID-001:** six independent grid presentation ports, retained
  detail placements and logical reveal implemented; the combined installed-APF
  QA fixture exercises all six together. See the [grid presentation acceptance
  scope](../qa/grid-presentation-acceptance.md) for the required final evidence
  and remaining limits. This is not official-theme redesign or full external
  theme certification.

- **AUR-THEME-FEEDBACK-001:** two independent feedback presentation ports,
  host-owned accessible message anchors, operational status and guarded summary
  actions implemented. The installed-APF fixture combines both feedback ports
  with the six grid ports. See the [feedback presentation acceptance
  scope](../qa/feedback-presentation-acceptance.md) for the required final evidence
  and remaining limits. Implementation is distinct from full-run acceptance,
  official-theme redesign or external conformance certification.

The presence, menu and form presentation ports are implemented, and external
editor and whole-theme conformance have passed the scoped CONFORMANCE-001H
verification. See the [acceptance record](../qa/theme-conformance-acceptance.md).

The following roadmap preserves historical task numbering. Items 1–5 have
been implemented and covered within their exercised conformance scope; items
6–15 remain subject to separate authorization. These are
theme-presentation tasks, distinct from the historical functional AUR-MENU-001,
AUR-FORM-001 and AUR-GRID-001 contracts. Shared action presentation scope must
be agreed explicitly; do not infer a new API from the inventory. The relative
order of the remaining editor conformance and new ports requires agreement.

1. AUR-THEME-EDITOR-001D (exhaustive external conformance; coordinate with later conformance work).
2. AUR-THEME-PRESENCE-001.
3. AUR-THEME-MENU-001.
4. AUR-THEME-FORM-001.
5. AUR-THEME-CONFORMANCE-001.
6. AUR-THEME-DEFAULT-001.
7. AUR-THEME-ALTERNATIVE-001.
8. AUR-THEME-CYBERPUNK-001.
9. AUR-THEME-VINTAGE-001.
10. AUR-THEME-ACCESSIBILITY-001.
11. AUR-SHOWCASE-THEMES-001.
12. AUR-RELEASE-009.
13. AUR-NPM-001.
14. AUR-NPM-002.
15. AUR-SHOWCASE-NPM-001.

Public publication targets **0.9.0**, subject to later acceptance and explicit
authorization. This document changes no version, manifest or lockfile and prepares
no publication. Showcase work belongs to its own later task and repository scope.

## Deferred decisions

RTL, dynamic loading of new theme packages, docking, a command palette, global
shortcuts, an `ng add` schematic, pnpm/Yarn certification and SSR/hydration
certification are outside the current scope. They must not become implicit
requirements of the next tasks. Deferral is not a claim that these capabilities
are implemented or permanently rejected.

## Maintenance and evidence

Future presentation tasks must consult this architecture and the specialized
contracts before proposing public ports or changing ownership. Keep approved
requirements, measured implementation, illustrative options and pending work
explicit. Update implementation status only when supported by code and evidence;
do not backfill nonexistent audit files or infer guarantees from roadmap names.

The authoritative architecture is written in English. The existing Spanish quick
guide provides a navigation entry to it; this does not establish a second, divergent
normative contract. Keep bilingual entry points consistent when their linked
capabilities change. Documentation checks must verify relative links, Markdown,
scope and factual consistency; a documentation-only change does not itself require
new packages, consumer changes or visual baseline regeneration.

## Declarative interaction policies

The [interaction policy contract](../contracts/theme-interaction-policies.md)
extends theme specialization without transferring functional ownership. Navigation
is the first implemented family; other families remain pending. See the
[repository acceptance record](../qa/aur-nav-dismissal-001f.md).
