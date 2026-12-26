# AUR-SURFACE-CONTRAST-001C — Ordinary surface color ownership

Status: static diagnosis and first incremental correction prepared; installed
Docker and visual qualification pending. Cross-reference: AAA-QA-OBS-003.
Separate from L4B-AUR-FB-011 (grid sizing) and AUR-HIGH-CONTRAST-001
(disabled controls, already included in dev.3).

## Evidence and scope

AAA-QA-OBS-003 evaluated 0.9.0-beta.2-dev.3 (93c5f5df797f1720007ac86c30ce980b84976948).
The source snapshot for the correction is dev d4979891728d31d49d638e7ee1914907e20fe46e;
the supplied revision comparison shows no intervening functional theme/runtime
changes. The supplied diagnostic archive contains 112 scenario JSON reports and
112 PNG captures. Counting color-contrast Axe nodes across those reports gives
158 Alternative, 71 Cyberpunk, 158 High Contrast, and zero Default, Vintage,
Alixar, Ánaga and Arán (387 accumulated occurrences, not unique defects).

The desktop loading message in the same scenario (07-states) resolves to
`#17251d` over `#000` in High Contrast, 1.32:1. The message and intermediate
containers are transparent. The nearest painted ancestor is the ordinary
`aur-surface-frame`, not the consumer card. The frame supplies a theme
background but no matching primary text, so the application's literal fallback
survives. Its legacy text input is available (captured High Contrast value
`#ffff00`), while the public text/surface overrides are absent. The equivalent
Alternative ratio is 1.08:1; Cyberpunk's base-color ratio is 1.15:1 and requires
manual review because of compositing/shadow effects. Default masks the fault
(15.92:1); Vintage's feedback message paints its own pair (13.58:1 base-color
ratio, with bevel effects). External themes provide explicit public text and
surface overrides in this scenario, yielding 13.01:1, 14.30:1 and 13.88:1
respectively. The absence of violations is not full accessibility acceptance. The five
mobile 07-states captures were also reviewed: dark frames contain nearly
illegible text in three themes; the light reference and classic bevel mask
the problem. The transparent presence disclosure outside a frame also has
poor contrast on the literal white consumer card in the dark themes. It is
not fixed by a framed-surface rule and requires correct consumer palette
resolution and a separate transparent-control review.

The consumer card uses `var(--aur-surface, #fff)` and
`var(--aur-text, #17251d)`. This does not resolve the legacy palette as
documented in design-tokens.md. The consumer must correct its own markup
using the documented pair or opt into the existing public role. Independently,
AUR owns its painted frame and should not rely on arbitrary inherited text.

## Static palette audit

The existing palette entries (Default host capture and four optional theme
scope palettes) were compared as solid sRGB color pairs using relative
luminance, rounded to two decimals. They match the documented legacy inventory.
These values do not include gradients, shadows, alpha compositing, state
opacity, browser native colors or user overrides.

| Theme | Text / background | Text / surface | Text / code | Muted / surface | Muted / code | Link / surface | On-accent / accent | Border / surface | Focus / surface |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Default | 13.04 | 14.14 | 12.56 | 6.06 | 5.38 | 8.11 | 10.72 | 3.76 | 3.53 |
| Alternative | 16.12 | 13.34 | 9.37 | 7.48 | 5.25 | 8.14 | 8.33 | 3.97 | 8.79 |
| Cyberpunk | 18.33 | 16.79 | 9.08 | 10.76 | 5.82 | 14.04 | 15.32 | 9.23 | 7.94 |
| Vintage | 8.08 | 18.10 | 9.95 | 12.08 | 6.64 | 16.01 | 16.01 | 9.15 | 16.01 |
| High Contrast | 19.56 | 19.56 | 19.56 | 19.56 | 19.56 | 12.79 | 19.56 | 21.00 | 6.70 |

The static regression in tests/surface-contrast.test.mjs reads these actual
CSS inputs and checks the pairs, without declaring any new palette values.
The selected base text pairs exceed 4.5:1 and the named geometric
border/focus pairs exceed 3:1. This is a palette check, not a claim about
every use of those colors. The defect is thus not resolved merely by
changing the official base colors. Computed and visual evidence remains
necessary in context.

## First increment and remaining audit

- Resolve primary text on `aur-surface-frame` at the same boundary as its
  background, via public text override, legacy text, then inheritance. Use the
  same fallback in the runtime-only layered presentation. No new tokens,
  default declarations of public tokens, theme identifiers, dependencies,
  per-component overrides or palette values. The inherited color is unchanged
  when a runtime-only frame has no applicable foreground token.
- Preserve the intentional appearance of specialized surfaces and states.
  Neutral children inherit the frame; controls and semantic feedback remain
  responsible for any independent foreground/background pair.
- The existing 56-token catalog is unchanged. No mandatory resolved-palette
  API, automatic color substitution, or new semantic state tokens are
  introduced. Explicit colors retain precedence.
- Further painted boundaries require separate review: neutral grid header and
  selected-row colors outside an ordinary frame, Vintage inset/raised feedback,
  transparent panel and tab regions, shell header/accent pairs, control
  placeholders and readonly/hover/pressed states. Existing error/info tokens
  are optional and have inherited or theme-specific fallbacks; do not mandate
  red/green or assume arbitrary colors contrast on arbitrary surfaces. Deriving
  future defaults from semantic base colors is a separate design decision, not
  part of this correction. Disabled presentation retains its existing policy.
- The previous common-surface probe compared geometry and background but not
  isolation from a consumer-owned text color. The additional installed probe
  uses the actual ListGrid frame, loading message, cell, and an independent
  unknown frame. It compares normal, literal consumer fallback, documented
  palette fallback, inherited explicit and local override scenarios in desktop
  and mobile for all five official themes. It checks foreground and nearest
  opaque base fill; gradients and compositing still require visual review.
- Keep the existing visual references and all existing assertions; do not
  update references to conceal unrelated regressions. Reproduce externally
  reported defects in official themes under equivalent conditions and explain
  differences, including masking factors and missing coverage.

## Qualification outstanding

Run the repository Docker formatting and quick check. The new browser case is
in common-surfaces, not currently in the independently qualified focused
browser allowlist. Run the normal complete browser workflow at the authorized
functional milestone (or qualify the focused path separately). Review the
captured images for the five themes on both viewports and historical reference
comparisons. Verify runtime-only fallback, external public override and real
Triple A integration with the later authorized combined candidate; the
browser fixture simulates external tokens but does not install Triple A themes.
No issuance or release acceptance follows from this patch.
