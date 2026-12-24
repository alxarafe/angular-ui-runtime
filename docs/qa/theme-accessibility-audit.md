# Theme accessibility — baseline audit (2026-12-09)

**Historical baseline and candidate audit.** The corrective unit has since passed its scoped acceptance; see [final accessibility acceptance](theme-accessibility-acceptance.md). This is a scoped review of the official theme accessibility limitations carried forward from [theme conformance](theme-conformance-acceptance.md) and [grid sizing](grid-sizing-acceptance.md), not a WCAG certification.

## Evidence and scope

- Verified functional baseline: `8fbf12809c4588db8b97a59837da966c8620c9c4`, run `20261209T072019Z-check-yqRbbq`, accepted, exit 0.
- Reviewed the retained source snapshot and the subsequent GRID-SIZING-001F documentation patch. The exact post-merge Git revision has not been supplied for this audit. No fresh browser execution is claimed.
- Evidence: `artifacts/tokens/accessibility-desktop.json` and `accessibility-mobile.json` in that run. Both contain identical measured values for the five official palettes.
- The current [token contract](../public/en/themes/contracts/design-tokens.md) adopts WCAG 2.2 AA as a design reference, not a certification claim. See [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [SC 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). A 3:1 contrast threshold concerns visual cues necessary to identify active controls or their states, not every decorative border.

## A11Y-01 — insufficient measured control-boundary contrast

| Theme | Shell text | Control text | Focus vs control surface | Border vs control surface | Border >= 3:1 |
| --- | ---: | ---: | ---: | ---: | --- |
| Default | 13.04 | 14.14 | 3.53 | 1.29 | No |
| Alternative | 13.04 | 14.06 | 3.51 | 1.29 | No |
| Cyberpunk | 15.58 | 13.45 | 12.69 | 2.46 | No |
| Vintage | 9.62 | 10.82 | 8.90 | 4.42 | Yes |
| High Contrast | 19.56 | 19.56 | 6.70 | 21.00 | Yes |

These are sampled computed-color ratios, not whole-theme scores. `tests/browser/specs/tokens.spec.mjs` measures `#inside-field input` and reports `borderAA` without asserting it; text, focus, target height and reflow do have assertions. The fixture uses a Default string renderer in the active theme scope. The outside adjacent surface, other editor types, states and native indicators are not established by this measurement. Do not equate `borderAA` with a complete accessibility verdict.

The shared border palette is used for both decorative edges and control identification. Default field CSS and Alternative's BOOLEAN select already consume `--aur-control-border`, with general and legacy fallbacks. The runtime's `visualControlStyles` also consumes that token, with its own native fallback. See `packages/themes/default/theme.css`, `packages/themes/alternative/theme.css` and `projects/ui-runtime/src/theme/visual-styles.ts`.

**Proposed B:** use the existing control-specific token contract and choose accessible default control-boundary colors, keeping decorative separators unchanged. Review the fallback mechanism before implementation: retain consumer token precedence, inherited legacy inputs, independent nested scopes, external and shell-free use, and native forced-color behavior. Do not default a public custom property on every host or set a theme-specific palette in the neutral runtime. Measure the actual adjacent backgrounds and require sufficient contrast for the chosen necessary boundary. Include the Alternative-owned select, native runtime editors and focus indicators; keep disabled exceptions distinct from enabled/readonly checks. Assert the verified threshold instead of recording a failing ratio as a successful test. No global palette redesign.

## A11Y-02 — High Contrast navigation coupling

`packages/themes/high-contrast/theme.css` currently selects `.theme-high-contrast aur-default-navigation a` to apply underlining and bold type. This is a dependency on another presentation's private structure, even though it preserves useful non-color affordances. It does not cover an independent external navigation renderer.

**Proposed C:** preserve High Contrast's link decoration and weight through a documented public presentation mechanism, preferably CSS-only if the cascade and default fallback requirements can be met. Review existing typography tokens before adding any. Avoid broad selectors for consumer-owned links, sibling renderer dependencies and duplicated navigation behavior. Verify active/inactive links, action buttons, disabled entries, selected-state semantics, keyboard activation, scope isolation and theme switches. Independent renderers may implement equivalent affordances without adopting Default markup.

## Existing evidence and limits

The retained browser suite covers selected navigation semantics, disabled entries, keyboard activation, retained focus, forced colors, enlarged text, responsive reflow and semantic icon names on exercised surfaces. Relevant suites include `navigation.spec.mjs`, `optional-themes.spec.mjs`, `tokens.spec.mjs` and `whole-theme-conformance.spec.mjs` under `tests/browser/specs/`. This audit did not establish new defects in those areas or independently certify all states and assistive technologies.

AUR owns reusable semantic behavior and fallback safety; each renderer owns accessible presentation under its public contract; consumers own the final composed page, content and custom styles. Preserve these boundaries. A complete WCAG audit of arbitrary applications, other browsers and real assistive technology is outside this corrective unit. Do not claim universal accessibility.

## Acceptance sequence

1. B: focused correction and contrast tests for A11Y-01.
2. C: independent navigation correction and focused tests for A11Y-02.
3. D: review intended visual deltas against existing references (desktop/mobile); do not change references merely to obtain a pass. Review consumer effects using the actual candidate archives before refreshing Showcase's pin.
4. E: authorized integral acceptance with exact source and package evidence, then document the result and remaining limits.

No dependency, version, public TypeScript interface, reference image or functional behavior changes are made by this audit. Root README files remain concise and unchanged.

## B — candidate correction (validation pending)

The original proposal to keep all decorative separators unchanged was reviewed
against the existing cascade. Official shell palettes expose `--theme-border`
as a legacy compatibility output, and the same value is consumed by controls
and separators. Introducing a public control-specific default on theme hosts
would mask inherited consumer values; prioritizing a private palette variable
over the legacy input would change the established control fallback semantics.

The candidate therefore changes the shared Default/Alternative border default
from `#dce3ed` to `#76859a`, and Cyberpunk from `#645b7b` to `#897e9d`.
Vintage and High Contrast are unchanged. Some decorative separators will also
change; this bounded palette change is intentional and must be reviewed in D.
The 52 public tokens, legacy output names, native fallback behavior and
precedence remain unchanged. No new renderer dependency is introduced.

Calculated contrast against the official light control fills and shell
backgrounds is at least 3.46:1 for the new light border, and at least 4.09:1
against the Cyberpunk control fill and shell background. These are calculated
palette ratios, not browser measurements. The existing browser test now
asserts both the measured control boundary and its adjacent background,
including the Alternative-owned select and a readonly field. The independent
token probe also checks native lossless controls; their uncustomized system
appearance remains a separate measurement, not a universal conformance claim.
Acceptance and visual review remain pending.

## C — candidate navigation correction (validation pending)

High Contrast no longer styles another theme's DOM. Its scope supplies two shared
CSS defaults for navigation links; DefaultNavigation consumes them below optional
public `--aur-navigation-link-decoration` and `--aur-navigation-link-weight`
overrides. The catalog increases to 54 tokens. Current links retain their
selected-state emphasis, and action buttons, disabled entries and consumer-owned
links are not restyled. See the [token contract](../public/en/themes/contracts/design-tokens.md)
for the exact cascade, including the scope-resolved High Contrast weight fallback.
The other official scopes clear these secondary defaults without masking inherited
public tokens. Independent presentations may adopt the tokens or own their visual
affordances. No renderer or navigation engine is duplicated.

The candidate extends the installed-package token probes and adds a navigation
regression test covering default and High Contrast appearances, inherited and
local overrides, current/action/disabled semantics, keyboard activation, scope
isolation and restoration after a theme switch. This is not a full WCAG audit.
Review the B palette changes and C navigation appearance before any reference
update. Package versions and dependency inputs stay fixed.

## Final disposition

A11Y-01 and A11Y-02 are closed within the exercised scope. Sections above retain the original audit and candidate decisions. See [final accessibility acceptance](theme-accessibility-acceptance.md) for measured contrast, visual evidence, exact package provenance and remaining limits.
