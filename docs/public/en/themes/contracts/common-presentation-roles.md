# Common presentation roles

The names below are public
CSS roles, not Angular selectors, field types, extra theme artifacts or ARIA roles.
They describe presentation families independently of their implementation or name.
Functional state, events and accessibility obligations remain in the existing
semantic contracts. A new component does not require a change to the catalog of
CSS selectors in every theme.

## Consumer integration rule

Use the existing public semantic control or presentation port whenever it fits
the functional requirement. For independently authored native controls, opt in
to the appropriate public family on the owned boundary. A theme registration
alone does not make arbitrary native HTML participate in these families.
Consumers must not use theme-specific markup, private selectors or local
geometry fixes to make ordinary controls match. Themes must implement common
appearance at the family boundary; intentional differences between semantic
control types remain explicit. A CSS role does not implement a semantic field
type, validation or query behavior.

A consumer acceptance scenario should include a native search field, ordinary
submit and retry buttons, and a public choice selector in the same view. Switch
all five official themes without changing consumer markup; check single-line
geometry, focus, disabled state and legibility. Report mismatches against the
public contract rather than hiding them with consumer CSS. This scenario is a
required follow-up, not evidence of completed visual acceptance.

## Shallow inheritance

| Role | Meaning |
| --- | --- |
| `aur-control-group` | An opted-in presentation subtree containing interactive controls. Themes may supply common state, focus, motion and control effects here. |
| `aur-field-controls` | Specializes that group for field controls, including label color and native field chrome. In Default and Alternative, opted-in single-line native editors share the same border-box geometry, including independently authored fields and password controls. Apply it together with `aur-control-group`. |
| `aur-editor-controls` | Controlled editor outlet scope. Default and Alternative share the single-line native geometry here, including delegated renderers. The existing editor-role attribute remains a compatible opt-in; geometry does not require adding a functional focus identity. |
| `aur-field-presentation` | Specializes the field family for an ordinary scalar label/control layout. Default supplies its common layout and native-control appearance here. Apply it with both parent roles. |
| `aur-field-compact` | Optional layout modifier for the scalar role: use the existing compact label and vertical rhythm. It does not declare a field type. |

An ordinary Default renderer inherits the first three classes from the shared
`DefaultFieldPresentationBase` directive. The base has no value API. Both
`FieldRendererBase` and `DefaultPasswordPresentation` derive from it, while their
value-bearing and value-free contracts remain separate. STRING, ENUM and PASSWORD
opt into the compact layout. A new scalar renderer inheriting the base acquires
the common roles without knowing the selected theme. An independent presentation
can opt into the same CSS contract with the corresponding classes on its host;
no dependency on another theme's TypeScript, private DOM or selectors is needed.

For example, a presentation unknown to the current themes can use:

```html
<my-email-presentation
    class="aur-control-group aur-field-controls aur-field-presentation aur-field-compact"
>
    <label for="email">Email</label>
    <input id="email" type="email" />
</my-email-presentation>
```

This is a CSS participation example, not a new AUR email artifact.
Use existing AUR semantic fields and editors for supported application requirements.
This example does not authorize replacing an existing semantic capability with
a native input or duplicating its behavior. Supply correct
native labels, states, accessibility and event behavior through the appropriate
functional contract. Opt in only on the owned presentation boundary, never on a
whole application merely to style unrelated controls. Common role styles may
apply to native descendants; nested official theme scope limits remain unchanged.
Themes may specialize an owned component or replace a registered artifact when
there is a real structural need. Public roles do not require a uniform DOM or
make all custom renderers inherit Default's layout automatically.

## Ownership and cascade

Default owns the shared scalar presentation rules. Cyberpunk and Vintage use the
common roles to supply their own control characteristics; they need not know which
concrete components participate. Alternative and High Contrast remain CSS-only
variants. PASSWORD retains its distinct value-free, projecting artifact contract;
all four optional official themes currently reuse Default's presentation. Its
retained input uses existing runtime fallback styles in the `aur-control-fallback`
cascade layer so unlayered theme rules can take precedence without specificity
workarounds. The value never enters a shared renderer context.

## Migration and acceptance

The candidate replaces the repeated 17-component interactive selector list in
Cyberpunk (13 occurrences), the four-member field list there, and both repeated
field lists in Vintage (eight occurrences in total). The field group includes
standalone neutral value presentations as well as document input/control hosts;
this makes Vintage field chrome consistent for that family. The old private
`.aur-default-field` selector is replaced, not retained as a second contract.
The existing semantic artifacts, public ports, theme registration, CSS scope
boundaries and package dependencies are unchanged. No Showcase overrides are
permitted. A consumer using private implementation classes must migrate to the
public contract rather than depend on the old selector.

The existing installed-password tests retain the sensitive-value, external
presentation, fallback and accessibility checks. The comparative probe also
checks the computed appearance of STRING, PASSWORD and a new test-only native
field that the themes do not enumerate. The full existing regression and visual
reference suites remain required, without updating references to conceal changes.
Do not treat a successful compile or static selector check as visual acceptance.

Pending after this candidate: review remaining layout and surface selectors
(including shell, form frames, grid bodies, tabs, menus and feedback) for common
responsibilities and private cross-presentation dependencies. Migrate each family
only where it demonstrably reduces duplication and preserves intentional
specialization. Do not create a speculative universal component hierarchy.

## Ordinary actions (001B candidate)

The native `button.aur-action-button` role opts into the ordinary action family.
Place it inside an `aur-control-group` to receive the family chrome and common
interactive theme effects. It does not declare a business action, change native
semantics, add an event handler or apply to navigation/tab artwork. The ordinary geometry in
neutral form actions, row actions, list query, paging and feedback shares
`visualActionLayoutStyles`; intentional placement, compact size, label wrapping
and pagination defaults remain local. The runtime keeps its neutral encapsulated
fallback for runtime-only installs; the Default stylesheet provides the public
role for independent themed presentations, using the same public tokens. Its
owning control group consumes the inherited typography tokens; the button
inherits that typography. The neutral fallback and theme stylesheet are
separate distribution surfaces, not new token defaults. No optional theme
needs to enumerate a new ordinary action.

A contextual message action can opt into `aur-action-context-color`
when its text must retain the color of the surrounding message. HAL NR/1 uses
its ordinary button bevel, hover, pressed and disabled rules for these actions;
only their enabled text color is specialized. The neutral feedback presentation
keeps its existing contextual base appearance outside HAL NR/1. Tabs, switches,
menu faces and other deliberate representations remain separate.

```html
<my-action-presentation class="aur-control-group">
    <button class="aur-action-button" type="button">Apply</button>
</my-action-presentation>
```

The installed APF probe compares a new unregistered native button with the
ordinary form action in all five themes. It changes inherited border color,
width, padding, minimum height and font size from one ancestor, compares focus
and disabled appearance, and retains native activation. The independent capture
set is stored under `artifacts/testbed/common-actions/` in the run. The existing Vintage
feedback test continues to require its semantic error color and bevel, including
forced-colors. Full existing functional and visual comparisons remain required.

## Framed surfaces and bevels (001C candidate)

| Role | Meaning |
| --- | --- |
| `aur-surface-frame` | Ordinary framed content: background, primary text, border, radius and padding. Use with `aur-surface-raised` for normal frame elevation. |
| `aur-surface-raised` | Common surface elevation, not a component identity. Default consumes the existing shadow token; HAL NR/1 supplies the raised bevel and its radius. |
| `aur-surface-inset` | A recessed content compartment. HAL NR/1 supplies its common recessed bevel and background; layout and any specialized border remain with the owner. |

A manually composed content container needs no form definition to acquire the
ordinary frame presentation:

```html
<section class="aur-surface-frame aur-surface-raised">
    <h2>Application content</h2>
</section>
```

The neutral form frame retains its original standalone fallback in the
`aur-surface-fallback` cascade layer. The Default stylesheet supplies the same
public-role defaults to independently authored content. The existing public
surface, border, radius, spacing and shadow tokens are consumed, not redefined.
Cyberpunk specializes the ordinary frame radius and glow; Vintage shares the
raised bevel between the form, Default panel and feedback summary, and the inset
bevel between groups and summary compartments. The scope includes independently
mounted Vintage panels and excludes nested other official themes. Forced-colors
rules apply to the roles, not an enumeration of component identities.

The ordinary frame resolves foreground and background together using the existing
public overrides and legacy palette. Descendants inherit the frame text unless
they supply their own semantic or structural color. This also applies to an
independent frame using the role; no descendant component selector is required.
A runtime-only frame retains inherited text and transparent background when
neither palette nor public overrides are available.

A panel that deliberately has a transparent background is not a framed surface.
The Default panel retains its existing background and geometry. Feedback retains
its own layout, semantic colors and background; its raised surface now also
consumes the shared shadow token when explicitly supplied. Window chrome, dialog
layout, menu branches, table header surfaces and tab geometry are distinct
specializations and remain subject to the following family audits. No functional
ownership, projection contract, theme registration or distribution edge changes.

The installed-package test compares a new unknown surface with a real form frame
in all five official themes, changes six public tokens at their common ancestor,
checks restoration and forced colors, and captures both surfaces in desktop and
mobile. Existing regressions and versioned visual references remain required.

## Native grid bodies and form headings (001D candidate)

| Role | Meaning |
| --- | --- |
| `aur-grid-table` | Explicit opt-in for native table geometry, header/cell chrome and presentation of native row selection state. |
| `aur-grid-scroll` | Native horizontal scrollport; keep the accessible label, keyboard reachability and overflow ownership with the presentation. |
| `aur-section-heading` | An ordinary form section heading; theme typography can specialize this role independently of the section component. |

The neutral list and detail table bodies consume one `visualGridTableStyles`
definition, retaining their different default cell padding and specialized
alignment, focus and placement rules. The Default stylesheet supplies the same
public table role to independent native presentations, with list density as its
fallback. The encapsulated runtime retains detail density and works without
Default. The existing surface-inset role on fieldsets supplies group chrome;
Cyberpunk and Vintage target this role instead of the form component selector.
Native table roles do not apply to arbitrary unowned tables or replace table,
row, cell or form contracts. Card presentations may choose a different layout.

A painted header resolves primary text independently of unrelated ancestor
text, unless a theme supplies an intentional header-specific foreground.
Selected rows retain their existing state-specific pair, and an independently
painted row stripe supplies its own ordinary text fallback. Neither table
geometry nor the selection contract is changed by color resolution.

A table with these roles may be authored independently without a registry entry:

```html
<div class="aur-grid-scroll" role="region" aria-label="Items" tabindex="0">
    <table class="aur-grid-table">
        <caption>Items</caption>
        <thead><tr><th scope="col">Name</th></tr></thead>
        <tbody><tr><td>Example</td></tr></tbody>
    </table>
</div>
```

The installed-package probe compares the ordinary list table and an independent
native table with header, cell and selected-row chrome in all five themes.
It verifies inherited header, border, padding, minimum width and selected surface
tokens, forced-colors behavior and the absence of the Vintage bevel on an
unowned table. Existing grid semantics, exact editing, card replacement,
focus/scroll tests and historical references remain required. No functional
inheritance is introduced between ListGrid and DetailGrid.

Build follow-up: the 001C installed testbed reports six `Empty sub-selector`
critical CSS warnings; the six nested Vintage button selectors
introduced in 001B are the likely source. Full CSS is loaded and the functional/browser check passes.
001F flattens those selectors with identical exclusion and state predicates.
Confirm that critical CSS extraction no longer warns in the installed testbed build;
this correction does not change the historical button expectations.

## Specialize at the family boundary (001E candidate)

The general definition is the starting point, not a visual constraint. Override
at the highest applicable abstraction: a theme may change an entire family's
appearance, including the structure when the existing presentation port permits
it. Descendants must inherit that specialization without individually registering
or redefining their chrome. Prefer inherited tokens and a single family rule;
use structural composition only when the representation truly differs. A new
member of a family must not require edits to each official theme. A local
exception needs an explicit semantic or structural reason; a list of concrete
components is not a family abstraction. Alternative and High Contrast remain
CSS-only equivalents of Default. Cyberpunk and HAL NR/1 may replace a shared
representation while preserving its functional contract.

| Role | Meaning |
| --- | --- |
| `aur-tabs` | Opted-in native tabs presentation with an owned direct `role="tablist"` child and native buttons with `role="tab"`. Apply with `aur-control-group`. |
| `aur-tab-panels` | Direct child of that presentation containing its owned `role="tabpanel"` children; the owner retains panel visibility and identity. |

Default supplies native tab geometry and states for independent presentations;
the selected tab retains the ordinary transparent face and underline (except
during pointer interaction or explicit structural theme specialization).
the encapsulated neutral runtime retains its existing fallback for installations
without Default. Cyberpunk replaces the decorative face for the whole tab family;
HAL NR/1 replaces the notebook family including its retained panel frame. Neither
needs a selector for the form implementation. The roles do not implement tab
selection, focus or keyboard policy; a manual presentation owns those obligations.
External tab presentations can opt in or supply their own structure.

Cyberpunk's existing common rail container and its owned `aur-cyberpunk-rail-control`
role now share primary rail layout, palette, native control geometry, typography
and responsive size between the legacy navigation and typed primary menu.
This role is private to the Cyberpunk rail artwork, not a new public navigation
port. The separate branch controls, link intent, disclosure and committed rotation
remain owned by their existing presentations. Other themes need not implement
that rail. The HAL NR/1 typed menu already shares `classicMenuStyles`; the
legacy and typed menu structures and their intentional behavior remain distinct.
Further family-boundary audit, including any remaining repeated state rules,
is required before beta; do not infer that every visual selector is now shared.

The installed-package probe compares the existing tabs presentation with an
independently authored native tab family in all five themes, tests inherited
spacing, height, padding and selected text tokens, keyboard focus, isolated
selection, unrelated tabs and forced colors, and records desktop/mobile images.
Existing navigation, typed menu, notebook, rhomboid and historical visual tests
remain unchanged. The critical CSS warning correction is included in 001F and
requires installed-build verification.

### Visual inheritance versus structural substitution

The scalar class hierarchy is currently internal to the Default package:
`DefaultFieldPresentationBase` supplies the common visual roles;
`FieldRendererBase` adds the ordinary value contract and PASSWORD inherits the
value-free base separately. Theme CSS can specialize the whole family through
these roles and inherited tokens. Default descendants and independent
presentations opting into the roles receive the active theme's visual rules.
Themes must not mutate the Default class or global registration.

At the A–F baseline this was not a dynamically replaceable Angular ancestor.
`ThemeDefinition` then resolved structural implementations by artifact, editor or
component port. 001G2A–D subsequently added the optional retained projecting
family slot, and 001G3A adds a common projecting surface candidate. See the
[family contract](presentation-family-specialization.md) and
[transversal audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md) for the current limits. A replacement of one
artifact cannot implicitly replace the ancestor of other compiled classes.
001G2–G4A add independent frame, controlled editor, surface and passive-face
slots through one sparse resolver. Selective installed tests cover common, type,
exact instance and local selection; registry tests cover future type keys for
projecting slots. Keep exact semantic contracts, injector scope, retained focus
and PASSWORD's value-free boundary. These slots select a complete compatible
presentation at each boundary, not a merged compiled template. The same
[transversal audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md) retains the remaining
structural gaps, including the value-free inner field regions and distinct
typed grid body contracts. CSS-role tests establish visual inheritance only.
Do not treat the number of source lines as an acceptance threshold: the
relevant improvement is a single definition for common responsibilities and
a reduced opportunity for inconsistent changes.


## Feedback and visual states (001F candidate)

| Role or metadata | Meaning |
| --- | --- |
| `aur-feedback-summary` | Passive summary presentation container; combines with the existing raised surface role. |
| `aur-surface-title` | Surface title band, independent of the content owner. |
| `aur-feedback-group` | Summary section, combined with the inset surface role. |
| `data-aur-feedback-kind` | Explicit `errors` or `deferred` group identity from the existing summary contract. |
| `aur-feedback-messages` | Passive text presentation; direct nonempty paragraphs use the existing inset role. |
| `data-aur-feedback-scope` | The existing `FeedbackMessagesScope` discriminator, not a new state. |

Default supplies the passive summary geometry, typography and group colors for
independent native presentations. HAL NR/1 specializes those roles, shares its
inset bevel and title band, and uses one private pending glyph definition for
loading and deferred checks. The native dialog title remains a supported
structural adaptation. Group order and neighboring status elements no longer
determine visual meaning. No selector refers to a particular feedback component
or list host. Empty text is not decorated and the existing owner still controls
whether a message or live region exists. Neither the CSS nor the metadata may
infer severity from source, mutate validation or editing state, or generate
an accessible announcement. Keep existing interactive summary and reveal ports.

The classic inset, summary and notebook panel paint a surface and therefore
resolve a matching ordinary text color. Explicit error and deferred group
colors remain independent. Other feedback containers that do not paint a
surface continue to inherit the enclosing text unless a public override
applies. Raised and inset roles alone do not mandate a filled background.

The installed-package probe reverses the order of the independent groups and
status messages, compares computed colors, typography, borders, background,
spacing and masks in the five official themes, overrides inherited tokens,
checks forced colors and captures desktop/mobile images. Existing functional,
accessibility and historical presentation tests remain required. This verifies
visual inheritance only; the structural family substitution requirement in 001G
is unchanged.

The classic button selectors are explicitly expanded for critical CSS parser
compatibility. The same exclusion predicate is repeated only across distinct
pseudo-state rules; it is not an enumeration of component types. This is a
compatibility exception to the former single nested selector, not a change to
button semantics or specificity. The installed build must confirm that the six
warnings disappear before closing this follow-up.


### Integrated visual regression guard (001G0)

The pre-family-refactor integrated business captures (run
`20261214T094349Z-check-foiA0j`) and the 001F captures (run
`20261214T183455Z-check-j1AqTo`) have identical dimensions. Of 38 matching
captures, 34 are pixel-identical; four Cyberpunk list captures differ. The
001D role selectors increased specificity relative to the encapsulated native
table styles, exposing a previously overridden header gradient and magenta
selected-row fill. Preserve the actual reviewed solid `#124860` fallback for
both, with public token overrides intact. Cyberpunk retains its typography,
row and control specialization; shared fill rules remain the single source
of these fallback colors. Protect absolute computed fills in the installed
independent and integrated scenarios as well as equality between presentations.
Do not replace historical images to accommodate this regression. Verify the
corrected integrated captures against the pre-refactor evidence before acceptance.

### Independent theme typography (001G1 first step)

Official standalone theme scopes and complete shells consume the same base
font family, font size and line height. Alternative and High Contrast reuse the
Default family declaration. Keep the owned shell selector as a compatibility
consumer for existing shell fallbacks; do not evaluate relative font sizes a
second time on the shell outlet host. Nested same-theme scopes retain ordinary
intermediate CSS inheritance. This step deliberately leaves palette capture,
page backgrounds, navigation geometry, controls and structural resolution
unchanged. It does not claim complete shell independence or family-level
structural substitution. The installed token probe compares identical native
text in the complete shell and independent scope, with and without inherited
tokens. Existing full-page visual references remain unchanged.

### Independent theme boundary (001G1B candidate)

Manual pages can import `ThemeScope` from `@alxarafe/aur` (or the runtime) and
project their own content into `<aur-theme-scope>`. It consumes the existing
injected `ThemeService`, reflects the active CSS class on one stable inner
surface, and does not create providers, a registry, a shell, a menu, or any
business behavior. Theme activation changes a class, not the projected view.
Its two DOM levels are necessary for the existing legacy palette capture: the
outer host reads inherited legacy values and the inner root exposes the shared
Default fallbacks. The existing Default shell uses exactly the same declarations.
The low-specificity scope fallback cannot override another theme's own palette;
public `--aur-*` tokens still take precedence at consumption. The runtime alone
provides a neutral transparent surface, with no official palette embedded.

This explicit boundary is optional; ordinary components and existing CSS scopes
remain supported. It does not impose a new application layout, copy Cyberpunk's
page artwork into independent controls, or change the full shell. The six
independent QA scenarios use the same installed component instead of supplying
their own theme background and foreground rules. Verify their actual palette,
retained nodes, inherited legacy and public tokens and existing family behavior.
This does not implement the pending structural family specialization; that work
must reuse the same theme resolution rather than introduce another registry.
