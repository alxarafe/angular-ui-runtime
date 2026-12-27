# Semantic CSS design tokens (AUR-THEME-TOKENS-001)

## Contract and cascade

Tokens are optional CSS custom properties with the public `--aur-` prefix. There
is no TypeScript token catalog, provider, warning or mandatory declaration. All
56 implemented tokens have effective consumers. The current eight-package distribution retains the explicit CSS loading and token
precedence contracts.

Install/register using the usual `provideAur()` or advanced `provideThemeRuntime`
composition, and load `@alxarafe/aur/theme.css`. Default needs no token declarations.
Order: Default CSS, additional theme CSS, consumer CSS. Installation does not
configure Angular or load styles. This contract does not certify pnpm/Yarn, SSR
or hydration.

Tokens are read at the element/property where used. No public `--aur-*` defaults
are declared by runtime or official theme CSS. Missing tokens use nested `var()`
fallbacks: control-specific token, general semantic token, internal theme
presentation default where supplied, corresponding legacy palette input if any,
then literal/system/inherited original value. Consequently a consumer token on
an ancestor is not hidden by a component or theme declaring a default.
High Contrast supplies its enlarged text, control geometry and state defaults
through internal `--_aur-theme-*` fallbacks; these are implementation details,
not additional public tokens. Other official theme scopes reset those defaults.
The public catalog contains 56 tokens; ordinary public overrides on an ancestor
or local instance continue to win.
The ordinary cascade resolves declarations of the *same* custom property: a local
instance declaration wins over inheritance, then specificity/order apply locally.
CSS-wide values and invalid CSS values obey browser rules; `var()` cannot repair
a supplied value that is invalid for its consuming property.

The five official palettes keep `--theme-*` as compatibility inputs, scoped to
`.theme-alternative`, `.theme-cyberpunk`, `.theme-vintage`, `.theme-high-contrast`.
Repeated nested classes of the same theme do not redeclare the palette: the outermost
scope supplies it, preserving legacy overrides on an intermediate ancestor.
Default and Cyberpunk preserve the ten legacy palette outputs on their owned shell
roots for external CSS that reads them without a fallback. Private host properties
capture inherited legacy inputs before root defaults are supplied. The capture and
alias live on separate elements, so inherited consumer overrides survive without
circular aliases. No new public token is defaulted on a component. Theme scopes
therefore work without the Default shell DOM. In an effective
scope a supplied new token takes precedence over its corresponding legacy input,
even when that legacy input is declared lower in the tree. A more specific control
token takes precedence over a general new token. There are no aliases pointing
from legacy properties to new properties, and no circular alias chains.

The neutral presentations use the existing control, surface, border and state
properties for native buttons and lossless text controls as well as native
fields. This common presentation is not a dependency on another visual theme;
registered independent presentations may replace it. Subsequent theme-specific
reviews must not change Default through a sibling theme; any shared neutral
change needs its own justification and Default regression review. The Default review keeps all presence actions and exact editor surfaces reachable. Action importance is
not inferred from an action identifier or its order.

Runtime CSS is Angular-encapsulated; theme styles target AUR classes/components.
No body/html or unrelated input/button rules are introduced. Multiple visual
scopes can coexist, independently of theme service selection. Use a wrapper for
an application-wide scope or an instance host for a local override. A component
outside a shell reads its inherited tokens and then its own fallbacks. External
shells can consume these same public properties; no deep Default selectors are
necessary. CSS layers were evaluated but not adopted: fallback-at-consumption
already preserves inheritance and existing unlayered consumer rules/order.

## Consumer-owned components

Prefer public presentation components and roles where they meet the requirement.
For custom markup, optional `--aur-*` properties are override inputs, not a
complete resolved palette. A literal white fallback alone can produce white
surfaces with inherited light text in dark themes. Resolve foreground and
background together using the documented legacy palette inputs:

```css
.application-panel {
    background: var(--aur-surface, var(--theme-surface, #fff));
    color: var(--aur-text, var(--theme-text, #172c46));
    border: 1px solid var(--aur-border, var(--theme-border, currentColor));
}

.application-control {
    background: var(--aur-control-surface, var(--aur-surface, var(--theme-surface, #fff)));
    color: var(--aur-control-text, var(--aur-text, var(--theme-text, #172c46)));
}
```

A framed AUR surface that supplies the ordinary palette background also
resolves primary text from `--aur-text`, then `--theme-text`, then inherited
color. This prevents a surrounding application's unrelated text color from
leaking into a nested themed frame. Transparent, unowned content does not
acquire a new color rule. A public token supplied by an application or theme
still wins; a custom surface or state must provide a compatible foreground
when its background differs from the ordinary palette.

Painted neutral grid headers resolve the ordinary text color alongside
`--aur-surface-secondary`; selected rows retain their existing selected
foreground and surface pair. An unpainted native disclosure uses
`--aur-control-text`, then `--aur-text`, then inherited foreground; its
painted hover state continues to use the existing control and palette fallback.
Themes that paint specialized surfaces (for example the classic inset or
notebook panel) supply the matching foreground without changing the semantics
of the content. Explicit error and information colors retain precedence on
feedback groups. A transparent feedback group with no semantic color override
inherits its surrounding text; it does not fabricate a new palette color.

These are consumer CSS examples, not a new resolved-token API or a guarantee of
contrast in arbitrary scopes. Do not depend on private `--_aur-theme-*` properties
or official theme DOM. Check actual foreground/background pairs, focus, selected
and disabled states in every supported theme, including High Contrast. Human
visual review is necessary even when functional tests pass.

## Implemented catalog

Fallbacks below are contextual to existing consumers: `inherit`, `currentColor`,
`transparent`, browser/system values and different existing lengths intentionally
preserve component-specific presentation. Palette values replace the listed
Default literals in the four optional official themes. Use root-relative lengths for base text sizing (for example `1.125rem`); percentages
and em units can compound at nested consumption points under ordinary CSS rules.
Spacing steps are lengths,
not a global density multiplier. The concrete independent consumer/property used
for every token is also recorded in `tests/browser/tokens.json`; browser tests
set each property alone, assert its real computed effect, and restore its fallback.

### Color (8)

| Token | Purpose | Fallback | CSS value | Consumers | Legacy | Example declaration |
| --- | --- | --- | --- | --- | --- | --- |
| `--aur-text` | Primary text | `#172c46 / inherit` | `<color>` | Shells, fields, panels and encapsulated runtime hosts | `--theme-text` | `--aur-text: rgb(31, 63, 95);` |
| `--aur-text-secondary` | Secondary text | `#52647b` | `<color>` | Default footer, navigation spans and native placeholders | `--theme-muted` | `--aur-text-secondary: rgb(31, 63, 95);` |
| `--aur-link` | Navigation link | `#164e9a` | `<color>` | DefaultNavigation links and buttons | `--theme-link` | `--aur-link: rgb(31, 63, 95);` |
| `--aur-accent` | Selected navigation emphasis | `#173e70` | `<color>` | DefaultNavigation selection, Cyberpunk panel edge, explicitly themed native checks | `--theme-accent` | `--aur-accent: rgb(31, 63, 95);` |
| `--aur-background` | Shell background | `#f3f6fa` | `<color>` | Default/Cyberpunk shells and navigation hover fallback | `--theme-background` | `--aur-background: rgb(31, 63, 95);` |
| `--aur-surface` | Panel/control surface | `#fff / accent / transparent` | `<color>` | Shell heading/navigation/tools, panels, form frames and native controls | `--theme-surface` | `--aur-surface: rgb(31, 63, 95);` |
| `--aur-surface-secondary` | Secondary selected surface | `#edf2f8 / transparent` | `<color>` | DefaultNavigation selected link and neutral grid headers | `--theme-code` | `--aur-surface-secondary: rgb(31, 63, 95);` |
| `--aur-border` | Control/form/grid borders | `#76859a / currentColor` | `<color>` | Default shell separators, fields, runtime frames/grids/feedback and High Contrast panel | `--theme-border` | `--aur-border: rgb(31, 63, 95);` |

### Typography (13)

| Token | Purpose | Fallback | CSS value | Consumers | Legacy | Example declaration |
| --- | --- | --- | --- | --- | --- | --- |
| `--aur-font-family` | Primary font | `system-ui, sans-serif / inherit` | `font-family list` | Shells, Default/Alternative fields and encapsulated runtime hosts | — | `--aur-font-family: monospace;` |
| `--aur-font-mono` | Exact binary output font | `inherit` | `font-family list` | DefaultBinaryRenderer output | — | `--aur-font-mono: monospace;` |
| `--aur-font-size` | Base text size | `.9375rem / inherit / native browser size` | `length, percentage or font-size keyword` | Shells, fields and encapsulated runtime hosts | — | `--aur-font-size: 19px;` |
| `--aur-label-size` | Label size | `.875rem / inherit` | `length, percentage or font-size keyword` | Default/Alternative field labels and runtime native-control labels | — | `--aur-label-size: 18px;` |
| `--aur-secondary-size` | Status text size | `inherit` | `length, percentage or font-size keyword` | Runtime status and small text, including DocumentControl fallback and presence controls | — | `--aur-secondary-size: 17px;` |
| `--aur-label-weight` | Label emphasis | `600 / inherit` | `font-weight number or keyword` | Default/Alternative field labels and runtime native-control labels | — | `--aur-label-weight: 500;` |
| `--aur-strong-weight` | Selected and heading emphasis | `700 / 650 / UA` | `font-weight number or keyword` | Default/High Contrast navigation and runtime h2/h3/legend text | — | `--aur-strong-weight: 800;` |
| `--aur-navigation-link-decoration` | Navigation link decoration | `none / underline` | `text-decoration-line keywords` | DefaultNavigation ordinary and current links | — | `--aur-navigation-link-decoration: underline;` |
| `--aur-navigation-link-weight` | Ordinary navigation link weight | `inherit / bold` | `font-weight number or keyword` | DefaultNavigation ordinary links | — | `--aur-navigation-link-weight: 600;` |
| `--aur-line-height` | Text line height | `1.45 / 1.5 / inherit` | `number, length, percentage or normal` | Shells, fields and runtime text (native select remains platform-controlled) | — | `--aur-line-height: 31px;` |
| `--aur-grid-white-space` | Grid cell white-space policy | `inherit` | `white-space keyword` | ListGrid/DetailGrid neutral body header and data cells | — | `--aur-grid-white-space: nowrap;` |
| `--aur-grid-overflow-wrap` | Grid cell overflow wrapping | `break-word` | `normal, break-word or anywhere` | ListGrid/DetailGrid neutral body header and data cells | — | `--aur-grid-overflow-wrap: anywhere;` |
| `--aur-grid-word-break` | Grid cell word breaking | `inherit` | `normal, break-all or keep-all` | ListGrid/DetailGrid neutral body header and data cells | — | `--aur-grid-word-break: break-all;` |

### Spacing (11)

| Token | Purpose | Fallback | CSS value | Consumers | Legacy | Example declaration |
| --- | --- | --- | --- | --- | --- | --- |
| `--aur-space-1` | Spacing step 1 | `.25rem` | `<length>` | ListGrid/DetailGrid scroll gutter | — | `--aur-space-1: 13px;` |
| `--aur-space-2` | Spacing step 2 | `.5rem` | `<length>` | FormComposition tab gap and narrow Default navigation gap | — | `--aur-space-2: 13px;` |
| `--aur-space-3` | Spacing step 3 | `.75rem / 12px` | `<length>` | FeedbackSummary padding, form gap fallback, nested navigation indent, optional panel/tools padding | — | `--aur-space-3: 13px;` |
| `--aur-space-4` | Spacing step 4 | `1rem` | `<length>` | Default shell spacing and DefaultFormPresentation padding | — | `--aur-space-4: 13px;` |
| `--aur-space-5` | Spacing step 5 | `1.5rem` | `<length>` | Default shell heading/navigation/content/footer padding | — | `--aur-space-5: 13px;` |
| `--aur-space-6` | Spacing step 6 | `2rem` | `<length>` | Wide Default shell content inline padding | — | `--aur-space-6: 13px;` |
| `--aur-field-gap` | Vertical field separation | `1.25rem / .75rem` | `<length>` | Default/Alternative renderer margins and FormComposition field separation | — | `--aur-field-gap: 11px;` |
| `--aur-group-gap` | Group separation | `.75rem` | `<length>` | FormComposition fieldsets | — | `--aur-group-gap: 11px;` |
| `--aur-control-padding` | Control internal padding | `8px / .5rem / .4rem .55rem` | `one to four lengths/percentages` | Default/Alternative controls and runtime control/menu/action padding | — | `--aur-control-padding: 11px;` |
| `--aur-cell-padding` | Grid cell padding | `.25rem .5rem` (list), `.35rem .5rem` (detail), `.5rem` (caption) | `one to four lengths/percentages` | ListGrid/DetailGrid cells and captions | — | `--aur-cell-padding: 11px;` |
| `--aur-action-gap` | Tab action separation | `.5rem` | `<length>` | FormComposition tablist | — | `--aur-action-gap: 11px;` |

### Geometry (7)

| Token | Purpose | Fallback | CSS value | Consumers | Legacy | Example declaration |
| --- | --- | --- | --- | --- | --- | --- |
| `--aur-control-min-height` | Minimum control height | `2.25rem / 2.6rem / 2.6em / auto` | `length` | Text/select fields, native lossless controls, form/grid/menu/feedback/selector/overflow buttons and Default navigation | — | `--aur-control-min-height: 49px;` |
| `--aur-field-max-width` | Maximum renderer width | `42rem` | `length, percentage or none` | Default/Alternative renderer hosts and neutral lossless text/select width | — | `--aur-field-max-width: 335px;` |
| `--aur-radius` | Control/surface corners | `.3rem / .35rem / .25rem / UA` | `border-radius lengths/percentages` | Default/Alternative controls, Default navigation, runtime controls and form surfaces | — | `--aur-radius: 7px;` |
| `--aur-border-width` | Ordinary border thickness | `1px / 2px / 3px / UA` | `length or thin/medium/thick` | Shell separators, fields, form/grid/feedback borders and optional panel edges | — | `--aur-border-width: 3px;` |
| `--aur-surface-shadow` | Panel/form elevation | `none` | `box-shadow list or none` | Default/Cyberpunk/High Contrast panels and DefaultFormPresentation | — | `--aur-surface-shadow: rgb(31, 63, 95) 0px 2px 4px 0px;` |
| `--aur-form-field-basis` | Preferred width of ordinary fields in flowing form groups | `18rem` | `length or percentage` | Direct fields in FormComposition groups | — | `--aur-form-field-basis: 270px;` |
| `--aur-grid-min-width` | Minimum native grid table width | `auto` | `length, percentage or auto` | ListGrid/DetailGrid neutral body tables | — | `--aur-grid-min-width: 1600px;` |

### State (10)

| Token | Purpose | Fallback | CSS value | Consumers | Legacy | Example declaration |
| --- | --- | --- | --- | --- | --- | --- |
| `--aur-hover-surface` | Navigation/button hover | `background / UA` | `color` | Default navigation and runtime buttons/summary | — | `--aur-hover-surface: rgb(31, 63, 95);` |
| `--aur-selected-surface` | Selected navigation/tab | `secondary surface / UA` | `color` | Default navigation and runtime current/selected controls | — | `--aur-selected-surface: rgb(31, 63, 95);` |
| `--aur-selected-text` | Selected navigation/tab text | `accent / inherit` | `color` | Default navigation and runtime current/selected controls | — | `--aur-selected-text: rgb(31, 63, 95);` |
| `--aur-active-surface` | Pressed navigation/button | `UA / transparent` | `color` | Runtime native buttons (form, grid, menus, feedback and overflow) | — | `--aur-active-surface: rgb(31, 63, 95);` |
| `--aur-disabled-opacity` | Disabled control opacity | `1 / .65` | `number from 0 to 1` | Default/Alternative disabled fields and runtime disabled/aria-disabled controls | — | `--aur-disabled-opacity: 0.65;` |
| `--aur-disabled-text` | Disabled control text color | `theme disabled text / control text / revert` | `color` | Runtime disabled interactive controls and Default/Alternative disabled fields and actions | — | `--aur-disabled-text: rgb(31, 63, 95);` |
| `--aur-read-only-surface` | Readonly input surface | `transparent / control surface / Field` | `color` | Default fields and native lossless inputs/textarea | — | `--aur-read-only-surface: rgb(31, 63, 95);` |
| `--aur-focus-color` | Keyboard focus color | `#bb7b00 / currentColor` | `color` | Default/Alternative/Cyberpunk and runtime focus indicators | `--theme-focus` | `--aur-focus-color: rgb(31, 63, 95);` |
| `--aur-focus-width` | Keyboard focus thickness | `3px` | `length` | Default/Alternative/Cyberpunk and runtime focus indicators | — | `--aur-focus-width: 5px;` |
| `--aur-focus-offset` | Keyboard focus distance | `3px / 2px` | `length` | Default/Alternative/Cyberpunk and runtime focus indicators | — | `--aur-focus-offset: 4px;` |

### Feedback (2)

| Token | Purpose | Fallback | CSS value | Consumers | Legacy | Example declaration |
| --- | --- | --- | --- | --- | --- | --- |
| `--aur-error-color` | Feedback section text (labelled in addition to color) | `inherit` | `<color>` | FeedbackSummary error section | — | `--aur-error-color: rgb(31, 63, 95);` |
| `--aur-info-color` | Feedback section text (labelled in addition to color) | `inherit` | `<color>` | FeedbackSummary deferred section | — | `--aur-info-color: rgb(31, 63, 95);` |

### Control (5)

| Token | Purpose | Fallback | CSS value | Consumers | Legacy | Example declaration |
| --- | --- | --- | --- | --- | --- | --- |
| `--aur-control-surface` | Control fill | `surface / Field` | `<color>` | Default/Alternative text/select controls and neutral buttons and lossless text/select controls | — | `--aur-control-surface: rgb(31, 63, 95);` |
| `--aur-control-text` | Control text | `text / inherit` | `<color>` | Default/Alternative controls and runtime native controls/menu controls | — | `--aur-control-text: rgb(31, 63, 95);` |
| `--aur-control-border` | Control outline | `border / UA` | `<color>` | Default/Alternative inputs/selects and neutral buttons and lossless inputs/selects | — | `--aur-control-border: rgb(31, 63, 95);` |
| `--aur-control-placeholder` | Placeholder text | `control text / UA` | `<color>` | DocumentControl and disabled-choice select placeholders; native placeholder pseudo-elements when present | — | `--aur-control-placeholder: rgb(31, 63, 95);` |
| `--aur-control-accent` | Native checkbox accent | `accent / auto` | `<color>` | Default/native checkboxes | — | `--aur-control-accent: rgb(31, 63, 95);` |

## Existing palette and literal inventory

The effective shell palettes are contextual compatibility fallbacks. Alternative
is the dark variant of Default, with a complete palette and native dark color
scheme. Explicit legacy and public overrides retain their precedence.

| Legacy input | Default | Alternative | Cyberpunk | Vintage | High Contrast |
| --- | --- | --- | --- | --- | --- |
| `--theme-background` | #f3f6fa | #111827 | #09051d | #7ab8b8 | #000 |
| `--theme-surface` | #fff | #1f2937 | #071528 | #fff | #000 |
| `--theme-text` | #172c46 | #f3f4f6 | #eef6ff | #161616 | #ffff00 |
| `--theme-muted` | #52647b | #b0bac8 | #b7c8df | #363636 | #ffff00 |
| `--theme-border` | #76859a | #78869a | #5cc6de | #484848 | #fff |
| `--theme-accent` | #173e70 | #79b5ff | #52f7ff | #000080 | #ffff00 |
| `--theme-on-accent` | #fff | #111827 | #09051d | #fff | #000 |
| `--theme-link` | #164e9a | #93c5fd | #52f7ff | #000080 | #40e0d0 |
| `--theme-code` | #edf2f8 | #374151 | #124860 | #c0c0c0 | #000 |
| `--theme-focus` | #bb7b00 | #fbbf24 | #ff78e8 | #000080 | #ff00ff |

Common original literals: Default field margin 1.25rem, maximum width 42rem,
label .875rem/600, control minimum 2.6rem (Enum 2.6em), padding 8px, border 1px,
radius .3rem; navigation radius .35rem, selected weight 700, secondary weight 650.
Runtime form/group gaps .75rem, tab/action gap .5rem, cell padding .5rem, form
surface padding 1rem and radius .25rem; menu targets 2.75rem. Original focus is
3px with 3px offsets in theme CSS and 2px in encapsulated runtime CSS. Surface
shadows default to none except for the reviewed Cyberpunk neon chrome. Native browser geometry and system colors remain fallback
inputs rather than fabricated fixed values.

Structural literals: Default columns 15rem/12rem, heading/footer padding
1rem 1.5rem, navigation 1.5rem 1rem, content 1.5rem 2rem; Cyberpunk 1440px max width,
horizontal wrapping navigation, 12rem rail, 16px gaps and 16px/24px padding. High Contrast
keeps its 3px panel frame and 1.1em emphasis; Cyberpunk keeps its 2px panel edge.
The ordinary border-width token can override those contextual widths explicitly.
There were no existing theme animations; no animation system is introduced.

## Examples

Default without customization requires only the normal stylesheet import. To
personalize Default without registering another theme:

```css
@import '@alxarafe/aur/theme.css';
.my-aur-app {
  --aur-accent: #305080;
  --aur-text: #183048;
  --aur-background: #f0f3f8;
  --aur-font-family: system-ui, sans-serif;
}
```

A CSS-only independent theme still has the minimal definition
`{ id: 'corporate', cssClass: 'theme-corporate' }`. Its CSS can contain only:

```css
.theme-corporate { --aur-accent: #305080; --aur-surface: #f8fbff; }
```

Partial density customization keeps a separate minimum interactive target:

```css
.compact-aur {
  --aur-field-gap: .5rem;
  --aur-cell-padding: .25rem;
  --aur-control-padding: .25rem .5rem;
  --aur-control-min-height: 2.75rem;
}
aur-form.order-editor { --aur-radius: 0; --aur-surface-shadow: none; }
```

Legacy-only consumers remain supported:

```css
.legacy-scope { --theme-text: #183048; --theme-surface: #fff; }
.mixed-scope { --theme-text: red; --aur-text: #183048; } /* new wins */
```

All tokens can be customized individually using the same scope/instance pattern.
Control color channels can override general palette channels for a single instance.
`--_aur-theme-font` is a private Vintage fallback, not an additional public token.
The `--_aur-default-legacy-*` and `--_aur-cyberpunk-legacy-*` properties are also
private host captures, not consumer configuration. Additional themes may define private variables; they are not added to this catalog.

## Inventory and migration boundaries

Before migration the runtime had no visual custom properties. It used encapsulated
styles in DocumentInput, DocumentControl, FormComposition, DefaultFormPresentation,
ListGrid/DetailGrid, FeedbackSummary, menu views, ChoiceSelector and ThemeShellOutlet:
currentColor borders/focus, native colors, direct paddings, wrapping, hidden rules,
and scrolling. These components now read optional tokens through encapsulated CSS;
no template, event, validation, focus algorithm or documentary contract is changed.
DocumentInput/DocumentControl edits are strictly their CSS plus the CSS imports.
Their existing ownership/lossless limitations remain unchanged.

Default had ten shell-local legacy palette declarations; colors/borders/focus used
those properties, while fonts, field width, corner radii, paddings and shell grid
sizes were literal. Its global rules are AUR-specific, including renderer hosts,
recursive navigation and shell-owned wrappers. It now consumes semantic tokens
with legacy/literal fallbacks. Its two responsive shell breakpoints remain 800px
and 680px. The internal navigation flex layout remains a structural Default rule.

Alternative replaces only Boolean. It shares Default shell and editor geometry
(including compact navigation, heading spacing and dirty-state styling) and supplies
its dark palette and native color scheme through `.theme-alternative`. The Default-only
accent heading remains unchanged. Vintage (HAL NR/1) remains CSS-only in
VINTAGE-001A, with a teal desktop, white data surfaces, grey secondary chrome,
navy selection, and a private sans-serif fallback on `.theme-vintage`. Scoped
rectangular controls and inset bevels retain public token precedence and native
focus. VINTAGE-001B replaces the shell and panel with owned rectangular window
chrome; the same palette and token precedence apply. VINTAGE-001C owns navigation with an ordered horizontal bar and native
disclosure branches; scalar fields remain direct Default fallbacks. High Contrast retains its distinct
panel renderer, black/yellow palette, underlined links and dark color scheme.
Cyberpunk owns its shell, navigation and panel. Its 1800px maximum width,
full-shell vector skyline, curved navigation tubes and luminous rounded work
surfaces follow the approved synthwave prototype. The tools follow the workspace
in normal document flow. Top-level navigation rotates on application-owned
current state; children preserve their order. A native disclosure is compact
at 600px and the rotation respects reduced motion. The opaque data surfaces
remain readable without glowing text. The vector scene has no external assets;
forced colors suppress decorative gradients, SVG tubes and shadows.
Theme-specific compositions and structural geometry are not forced onto a common layout. Theme globals remain scoped to AUR
or the explicit visual theme class. No runtime branches on official theme IDs.

Without new tokens, existing consumers retain their original contextual fallbacks,
including native/system colors where previously used. Legacy palette variables
continue at their historical theme-package consumers; they are not newly imposed
on unrelated native runtime controls. New semantic properties can style those
controls explicitly, without TypeScript or presentation adapters. Newly supported
scopes outside the Default shell can supply inherited text/font presentation.
There is no new filled navigation state. Palettes, component structures, official
shell dimensions and responsive ordering are retained.
Before/after screenshots use equivalent historical optional-theme documents;
computed and visual evidence is stored under `artifacts/tokens/` and the existing
testbed optional-theme evidence directories. A token override is allowed to change
appearance intentionally; untouched contextual defaults are retained where possible.

## Accessibility and limits

WCAG 2.2 AA is the design reference, not a certification claim. Text contrast,
focus visibility, control dimensions, 320px reflow, enlarged text, forced colors,
and existing interaction semantics are checked in browser. Existing explicit
labels, selected markers and feedback section headings remain; color is additional
presentation, never the sole state signal. Forced-colors focus uses system
Highlight and does not disable automatic color adjustment. Native select line-height remains platform-controlled in Chromium (`normal`),
even though surrounding text and other controls consume the line-height token.
Use the independent minimum-height/padding channels for native control geometry;
this task does not remove native appearance to force an incompatible property.
No new animation is
introduced; existing reduced-motion browser runs are retained.

ACCESSIBILITY-001B strengthens the shared Default/Alternative and Cyberpunk
border defaults. Some decorative separators using that same palette value also
change intentionally; no new token defaults or changes to override precedence
are introduced. The focused browser probes check the necessary control boundary
against both the control fill and the adjacent surface. This does not claim to
resolve every contrast/target-size limitation. Consumer CSS may introduce insufficient contrast,
small targets, clipping or invalid values. Consumers remain responsible for their
chosen palette, dimensions and accessibility checks. Density does not automatically
scale targets; set a suitable minimum height independently.

References: [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and
[non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast).
Focus Appearance (2.4.13) is AAA, not an AA certification requirement.

Native checkbox accent remains browser-managed until `--aur-control-accent` or
`--aur-accent` is supplied. Legacy `--theme-accent` continues to affect navigation
and panels, without newly recoloring the checkbox.

The selected Default top bar now reads the existing `--theme-on-accent` legacy
input for its foreground. When overriding the top bar surface/accent, provide a
contrasting foreground through that legacy input. Its future semantic counterpart
`--aur-on-accent` remains deliberately outside this implemented catalog.

Warning/success feedback colors, icon size/color and elevated-surface subdivisions
remain future proposals outside this implemented contract: there are no corresponding
semantic consumers today. This task adds no replaceable icon system, presentation
ports, new packages, providers, dependencies or version changes.

The [QA matrix (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/design-tokens.md) maps acceptance A–K to concrete probes.

## Neutral grid body layout (AUR-THEME-GRID-SIZING-001)

ListGrid and DetailGrid use the same four optional inherited properties in their
built-in neutral body presentations. All official themes currently reuse these
bodies. The table still has `width: 100%`; the minimum applies to that table,
not the grid host or its scroll region. Unset minimum width uses `auto`.
Cell white-space and word-break inherit by default; overflow-wrap defaults to
`break-word` to prevent inherited `anywhere` from reducing intrinsic column
widths. Explicit public wrapping tokens retain precedence. Captions, controls with their own
styles, selection, editing and scroll-region semantics are not redefined.

Set the policy on a consumer-owned wrapper or an individual grid host. For
example:

```css
.catalog {
    --aur-grid-min-width: 64rem;
    --aur-grid-white-space: nowrap;
    --aur-grid-overflow-wrap: normal;
    --aur-grid-word-break: normal;
}
.order-lines {
    --aur-grid-min-width: 60rem;
    --aur-grid-white-space: nowrap;
}
```

A narrower viewport can scroll within the named, keyboard-focusable region.
Do not apply a minimum width to the outer grid host. A nested grid inherits the
policy unless overridden. An independent body may consume these optional tokens
or own a different layout; no table, DOM selector or CSS implementation is
required by its public presentation interface. Tokens do not add layout fields
to the semantic grid context. Consumers are responsible for selecting suitable
widths and wrapping policies for their content and accessibility needs.

Existing consumers that size private fallback table/cell markup should migrate
those rules when adopting the new packages, rather than relying on selector
specificity against the neutral body implementation.

## Navigation link affordances (AUR-THEME-ACCESSIBILITY-001C)

The legacy DefaultNavigation renderer reads two optional public tokens at its
links. `--aur-navigation-link-decoration` controls ordinary and current links;
`--aur-navigation-link-weight` controls ordinary links only. The current link
retains `--aur-strong-weight` (700 if unset), its selected surface, color and
indicator. Action buttons, disabled entries and consumer-owned links outside
that renderer are unaffected. Link activation and navigation state are unchanged.

Official theme scopes supply secondary defaults through
`--theme-navigation-link-decoration` and `--theme-navigation-link-weight`.
These are new shared theme-default inputs, not historical palette aliases or
shell outputs. High Contrast supplies `underline` and `var(--aur-strong-weight, bold)`;
the other official scopes clear these inputs, retaining `none` and inherited weight.
Public tokens take precedence even when supplied above the theme scope. Repeated
same-theme scopes follow the existing palette scope convention. The High Contrast
weight fallback resolves `--aur-strong-weight` at the theme scope; to customize
an ordinary link or a descendant navigation instance use the new navigation
weight token directly. Current-link and heading emphasis remain independently
controlled by `--aur-strong-weight`.

Independent navigation presentations may consume these optional tokens and
secondary defaults or implement equivalent non-color affordances themselves.
The contract neither requires Default markup nor guarantees accessibility of
arbitrary consumer styles. No new TypeScript port is introduced.


## Cyberpunk circular navigation and synthwave shell

Cyberpunk owns its navigation renderer. The curved SVG tab face consumes inherited
control border, border width, link, control/surface and selected-surface/text
properties through private fallback channels; its fixed vector curve is a
presentation detail. The ordinary CSS focus target consumes the existing radius,
minimum height, padding and focus tokens. The full-width shell uses a static
vector landscape, opaque work surfaces and rounded neon frames; consumer
`--aur-surface-shadow` suppresses frame glows. The existing public catalog remains
closed. Forced colors remove decorative imagery and render native borders.
Only application-provided `current` state rotates the top-level DOM order;
children remain ordered and native link/intent semantics are unchanged. Rotation motion
is limited to 280 ms and skipped under `prefers-reduced-motion`.

### Cyberpunk reactive presentation (theme-local)

The Cyberpunk review introduces no public tokens. Its native navigation keeps
stable hit targets, contiguous rounded SVG faces and circular ordering driven
only by application-owned `current` state. Consumer geometry and color tokens
still take precedence at consumption. Fine-pointer hover uses visual transforms
and illumination without changing layout; focused editors, disabled/read-only
controls and grid rows do not scale. Reduced motion removes visual expansion
and transitions, while forced colors preserves native focus and current-state
indicators without decorative glows. Reactive styles are scoped to AUR-owned
presentation hosts under `.theme-cyberpunk` and stop at nested shells of other
themes or nested explicit official palettes. No runtime routing, validation or
action semantics are inferred from labels, IDs or placement.
