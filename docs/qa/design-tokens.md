# Semantic token verification

AUR-THEME-TOKENS-001 retains the historical functional suite and adds installed-APF
computed-style probes. This document describes the reproducible checks, not a
claim of complete WCAG conformance or a redesign approval.

| Acceptance | Evidence |
| --- | --- |
| A Default without configuration | Original default/optional-theme browser suites, no public token defaults or required provider changes |
| B Default CSS customization | Each of 56 tokens independently changes a computed property without theme registration |
| C CSS-only independent theme | Minimal token-css definition, shared Default renderers and consumer-owned scope CSS |
| D Partial configuration | Individual-token set/remove cycles restore contextual computed fallbacks; unspecified categories retain their values |
| E Inherited components | Five official themes, Default field and nested form under the active theme's scope |
| F Isolated components | Fields, form, list/detail grid and native lossless controls outside any shell |
| G Legacy | Nine historically consumed legacy inputs, preserved legacy shell outputs for external CSS without fallbacks, unchanged external-only on-accent semantics and semantic precedence; intermediate legacy overrides survive nested same-theme hosts |
| H Independent scopes | Two simultaneous sibling scopes; per-instance refinement does not alter sibling controls |
| I External shell | Public-contract shell component, no Default shell nodes, inherited Default fields still adopt scoped tokens |
| J Facade | Registry case A declares only the facade, uses provideAur and the facade CSS export, and verifies consumer CSS padding/radius tokens in browser; the isolated testbed additionally covers the complete catalog |
| K Dynamic changes | CSS changes, theme, language and locale retain session/state/save identity, exact drafts, validation counters, focus/caret and functional intent counters |

`tests/browser/tokens.json` is QA data, not a runtime catalog consumers must load.
Its 56 rows identify real consumer selectors/properties and independent override
values. Browser checks read getComputedStyle, including focus, pressed/hovered,
selected, readonly, disabled and placeholder states, rather than only searching
CSS source. Static catalog checks supplement those real-browser checks.

The narrow-flow probe uses a 320 CSS pixel viewport and enlarged root text (200%),
plus a partial density override with a separate 44px control minimum. Forced colors
and automatic system adjustment are checked; existing reduced-motion runs remain.
Historical optional-theme tests measure palette/native-control contrast and
preserve accessible state semantics, regional formatting and lossless editing.

Before migration, run `./bin/check` on the clean baseline and retain the generated
`artifacts/testbed/optional-themes/{desktop,mobile}/{theme}/` evidence under
`artifacts/tokens/before/`, together with the original package inventory. After
migration the same historical scenarios generate equivalent viewport/full-page
screenshots. Compare all five themes at both viewport sizes and record numerical
image differences separately from deliberate token customization. These are QA
artifacts, never distributed production files or committed visual baselines.

The token contract inventories structural versus common presentation decisions and
records the intentionally extended inheritance/focus/placeholder behavior. Visual
checks must assess those changes without accepting unrelated geometry or palette
redesigns. No DocumentSession, editing algorithm or documentary contract is changed.

Reports and screenshots do not certify every possible consumer palette, density,
browser, assistive technology or external theme. See the accessibility limits in
[the token contract](../public/en/themes/contracts/design-tokens.md).

## Baseline visual comparison for this migration

The clean baseline is `5e165139d77640baeb2074bd6456725e3c926fd7`.
Compare the original and migrated equivalent viewport/full-page screenshots for
all five themes and both viewport sizes. Native checkbox accent retains browser
behavior unless a new accent token is supplied: legacy accent did not previously
style that consumer and is not newly imposed on it. This avoids an unnecessary
static visual change during migration.

The numeric comparison uses the original PNGs through a browser canvas, without
editing images or introducing dependencies. Results are in
`artifacts/tokens/visual-comparison.json`. Computed catalog and per-viewport
accessibility measurements are stored alongside it. The accessibility report
records historical border ratios even where below 3:1, rather than disguising
those limits with a broad automated conformance claim. These visual samples do
not represent every possible document, state or consumer palette.

AUR-THEME-GRID-SIZING-001 extends the catalog with four optional neutral grid
body tokens. The dedicated browser probe checks both body types across the five
official themes, local overrides, bounded horizontal overflow and keyboard
scrolling. Consumer migration and visual acceptance remain separate checks.

## Accessibility correction

AUR-THEME-ACCESSIBILITY-001 retains the control-border contract and corrects the
sampled official palette defaults. The installed-APF browser probe now asserts
control and adjacent-surface boundary contrast, with additional readonly and
Alternative select coverage. Two optional navigation-link tokens remove High
Contrast’s dependency on Default navigation markup. See [accessibility acceptance](theme-accessibility-acceptance.md)
for measured results, reference provenance and limitations.
