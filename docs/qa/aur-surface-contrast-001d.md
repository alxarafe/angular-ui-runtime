# AUR-SURFACE-CONTRAST-001D — Specialized surfaces and semantic states

Status: incremental source correction and regression probes prepared. Cross-reference
AAA-QA-OBS-003 and [001C](aur-surface-contrast-001c.md). The reconstructed
baseline is dev d4979891728d31d49d638e7ee1914907e20fe46e plus the exact 001C
patch. The maintainer reported 864 passed, 6 skipped in the complete Docker run
20261225T112256Z-check-YfklIb; that result qualifies 001C, not this increment.

## Audit: painted versus transparent ownership

The 001C evidence establishes differing foreground/background ownership, not
an inadequate ordinary palette. The same mechanism was traced through
visual-styles.ts, the Default public roles, the four optional theme packages,
form tabs, grid bodies, presence, menu styles and feedback presentations.
The findings below are source analysis; the new isolated scenarios still
require actual installed-package browser execution.

| Surface or state | Source finding | Decision |
| --- | --- | --- |
| Neutral grid headers | Runtime and Default role paint the secondary surface but previously relied on inherited foreground. | Pair with primary text, preserving Cyberpunk's cyan header specialization. |
| Selected rows | Neutral control styles and Default public role already consume selected surface and text. Vintage owns a navy/white pair; Cyberpunk retains its reviewed solid fill and light text. High Contrast owns the darker selected surface. | Preserve selection colors and behavior; verify both ordinary and independent grid cases. |
| Cyberpunk even row | A scoped, nonselected stripe paints a derived surface, without owning its foreground. | Use existing primary text resolution, not a new token or replacement fill. |
| Vintage inset, feedback summary and tab panel | Existing scoped gray fills can inherit arbitrary surrounding text. The feedback message already owns a matching pair. | Resolve primary text on the painted roles, retaining the bevels, heading band and semantic group precedence. |
| Transparent presence disclosure | Shared visualControlStyles supplied palette text even when the summary was not painting a background. That may be light text over a literal white consumer surface. | Inherit the actual surrounding text after explicit control/primary overrides. Keep the existing palette fallback when hover paints a surface; do not change native details behavior. |
| Default, Alternative, Cyberpunk and High Contrast feedback groups | No independent fill on the passive group; optional error/info color falls back to inherited foreground. | Preserve the transparent state and explicit semantic inputs; do not force a hue. |
| Shell accent/title bands | Existing on-accent palette input is paired with the accent paint, including the classic title band. | Retain the pair; a consumer overriding accent must also provide a compatible on-accent value through the existing contract. |
| Tabs and navigation | Neutral tabs and links include transparent states, optional selected colors and native/system fallbacks; Vintage and Cyberpunk own specialized faces. | Preserve reviewed identities and interaction policies. Do not blanket-recolor navigation. Separate contextual hover/pressed and tab-label checks from the demonstrated surface ownership defect. |
| Controls and disabled states | Shared control surface/text, read-only, placeholder, hover/active and disabled tokens already exist. High Contrast has explicit disabled foreground/opacity policy from AUR-HIGH-CONTRAST-001. | Preserve behavior; assess native placeholder/system-color and state compositing in actual rendered contexts before further changes. |

The trigger for painted surface failures is an independent inherited foreground
that does not belong to the painted palette. A light theme may mask the
problem when the consumer also uses dark text. The inverse mechanism affects
transparent controls choosing a light palette text color on a consumer-owned
white surface. In AAA-QA-OBS-003 the external themes' explicit tokens mask this
mismatch; that is not proof of correct inheritance in general. Ordinary
grids inside the 001C frame can also mask the remaining independent
header/stripe issue. The new fixtures exercise independently authored roles
without requiring a concrete presentation component selector.

## Solid color analysis

These are calculated sRGB base-color contrasts, not measured browser
compositing. The 001C palette audit includes every official theme. Additional
specialized pairs from the source are:

| Pair | Base ratio |
| --- | ---: |
| Default header and selected row, primary on code | 12.56 |
| Alternative header and selected row, primary on code | 9.37 |
| Cyberpunk header, #a7f9ff on #124860 | 8.31 |
| Cyberpunk selected row, #eef6ff on #124860 | 9.08 |
| Cyberpunk stripe, #eef6ff on approximately #081c2f (existing 87/13 sRGB mix) | 15.82 |
| High Contrast header, yellow on black | 19.56 |
| High Contrast selected, yellow on #303030 | 12.29 |
| High Contrast hover, yellow on #202020 | 15.17 |
| Vintage primary on gray inset/panel/header | 9.95 |
| Vintage error group, #800000 on #c0c0c0 | 6.02 |
| Vintage deferred group, #000080 on #c0c0c0 | 8.80 |
| Vintage selected, white on navy | 16.01 |

On the literal white consumer card, Alternative, Cyberpunk and High Contrast
primary colors yield 1.10, 1.09 and 1.07 respectively; inherited #17251d
yields 15.92. Conversely, white text on a classic gray painted panel yields
1.82. These demonstrate the two directions of the ownership error. The
ordinary solid fallback pairs need no replacement colors. These estimates
exclude opacity, shadows, gradients, subpixel rendering, system forced
colors and arbitrary consumer overrides.

## Compatibility and responsibilities

- No new tokens, changes to the 56-token inventory, palette definitions,
  public TypeScript API, theme IDs, functional states, focus behavior,
  dimensions, dependencies or consumer-specific overrides.
- Preserve explicit override precedence, alternate theme scope boundaries,
  neutral inheritance, existing optional error/info colors and official
  specialized appearances. A paint owner resolves its pair; a transparent
  surface does not impose an unrelated palette by default.
- Success and warning have no independent public semantic color consumers in
  the current catalog. No fixed red/green rule and no arbitrary contrast
  algorithm are added. A future generalized derivation policy would require
  an explicit contract decision and evidence of the need. Existing Cyberpunk
  stripe derivation is preserved, not generalized.
- Explicit foreground/background choices remain the responsibility of their
  author. This is not a guarantee of accessibility for arbitrary custom
  color pairs. Do not change historical visual baselines merely to pass tests.

## Regression and qualification

The previous tests compared role geometry and selected-state styling, but
did not place independently painted surfaces under a conflicting consumer
foreground. Four additional browser cases (desktop and mobile) exercise:

1. Native ListGrid and independent table headers, selected rows, and Cyberpunk
   stripe under the literal consumer fallback; explicit primary/secondary and
   selected overrides; restore original colors.
2. Actual and independent feedback summaries and error/deferred groups,
   loading messages and independent inset; equivalent five-theme parent
   fallback; explicit error/info tokens; capture both viewport sizes.
3. Native presence summary on a white parent, independent control text
   override, a desktop hover contrast check, captures and keyboard open/close
   in all five themes.
4. Actual and independent classic notebook panels under a dark parent with
   white text, capture the result, then a deliberately paired public override.

The browser helper samples computed opaque base colors in sRGB, including CSS
color-mix, and rejects translucent base fills rather than silently treating
them as opaque. It does not evaluate actual pixels, background images, shadows
or state opacity. Existing forced-colors, keyboard, disabled, tab, navigation,
icon, layout and historical visual tests remain required.

Docker formatting, quick-check, complete installed-package browser workflow,
and visual review of new and existing captures remain pending for 001D. The
new screenshots are evidence, not replacements for historical references.
Review native placeholders, compact clear actions, readonly and pressed/hover
states, neutral tab labels and complex shell decorative surfaces with rendered
evidence; do not invent a new token or change a reviewed identity without a
demonstrated need. Real Triple A and external-theme acceptance remain pending
the explicitly authorized combined development candidate. No candidate is
issued by this increment.

## Final qualification — 2026-12-26

- Complete Docker check: 872 passed, 6 skipped, 0 failures.
- Execution: 20261226T083308Z-check-9R7OXy.
- Visual review of 42 initial captures completed.
- Cyberpunk independent table caption contrast corrected and
  verified visually on desktop and mobile.
- Final qualification of the 001C and 001D scope: PASS.
- No new public tokens or distribution issued.

This result supersedes the pending qualification status above.
