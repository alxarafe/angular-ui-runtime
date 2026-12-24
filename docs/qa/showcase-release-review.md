# Showcase pre-beta review

The initial Showcase review of the distribution built from AUR `92ffef9`
reported these concrete issues. This is a limited correction phase, not a
new feature or general architecture project. Preserve the existing five official
themes and the consumer boundary.

| ID | Finding | Owner | Status |
| --- | --- | --- | --- |
| 01 | Compact account popup may extend outside the viewport | Runtime | Selective installed browser PASS (001A); release acceptance pending |
| 02 | Compact account disclosure and popup miss inherited palette fallbacks | Runtime | Selective installed browser PASS (001A); release acceptance pending |
| 03 | Horizontal dropdowns allow multiple open siblings | Runtime and opting-in presentations | Selective installed browser PASS (001A); release acceptance pending |
| 04 | Settings panel layout and declarative composition | Showcase | Runtime probe PASS (001B); Showcase integration pending |
| 05 | Cyberpunk heading decoration interferes with settings readability | Cyberpunk | 001C selective PASS; historical visual gate rejected; 001C1 refinement pending |
| 06 | HAL NR/1 group legend is crossed by the bevel | HAL NR/1 | 001C selective PASS; release acceptance pending |

See [the menu presentation contract](../public/en/navigation/contracts/menu-presentation.md) for
the new expansion policy and compact account behavior. The remaining dismissal
policy for horizontal dropdowns (outside pointer and terminal activation) needs
interaction and native-link review; do not claim it as implemented. Any missing
reusable capability discovered in settings composition must be registered with a
corresponding manual page rather than implemented as a Showcase-only workaround.
No historical visual reference is changed by the candidate patch.

The runtime source already supplies `SemanticField`, labelled fixed selector
pages, scalar BOOLEAN, reactive theme/i18n services and the shared projecting
surface resolution. Use these contracts rather than adding a settings-specific
registry or service. The [manual composition guide](../public/en/composition/manual-page-composition-guide.md#immediate-application-settings)
records the usage and an installed browser probe checks immediate scalar
settings and unrelated retained drafts. The selective probe has passed; full
acceptance remains pending. The consumer must still validate its actual layout, permission/policy
choices, theme changes and screen state. Heading decoration and the group
legend remain distinct official-theme issues (05 and 06).

## 001C — theme-owned chrome

001B selective evidence `20261215T121844Z-testbed-preview-LlzK2T` records
36 passing browser cases (18 desktop, 18 mobile), no failures, skips or flaky
results. It is not a full acceptance run. The actual Showcase settings
composition has not yet been validated.

Cyberpunk now allows the projected heading to share the available row and
wrap, rather than imposing a fixed 54% cap at desktop widths. HAL NR/1 uses
an interrupted native grooved fieldset border instead of an inset shadow
that can cross its legend. Other inset surface roles retain their bevel.
The candidate changes no public APIs or reference images. Review the new
captures and any differences against the historical visual references before
approving a deliberate baseline revision. The remaining horizontal-menu
dismissal policy stays explicitly pending.

## 001C1 — preserve the compact title presentation

001C selective review passed 70 browser cases. Full check
`20261215T123507Z-check-U8WfRl` reported 730 passing, one skipped and one
failed case in the historical icon visual gate. Its first rejected capture
was desktop Cyberpunk viewport: 55,930 changed pixels, maximum channel delta
150, and 44,031 changed pixels outside the frozen rasterization map. The
001C selective captures independently show changes confined to the Cyberpunk
heading in both viewport sizes and both capture types. The other sixteen
historical gallery images are pixel-identical in those selective captures.

The flex-growing projected wrapper extends its decorative translucent
background beyond the title. Keep intrinsic flex sizing for projections
containing only a single semantic HTML heading; composite content continues
using the available space. This is a theme-owned structural distinction,
not a consumer ID, override or public API. Neither case has the old fixed
54% width cap. Preserve the existing title artwork, composite settings probe,
forced-colors checks and historical comparison. No reference images or
rasterization allowances are changed. Installed APF regression and final
release acceptance are pending.
