# AUR-CONTROL-GEOMETRY-001

## Scope

Follow-up to L4B-AUR-FB-010 and the presence disclosure correction.

## Initial diagnosis

The geometry audit inspected 910 interactive targets across eight
scenarios, five official themes and two viewport profiles.

Three groups of undersized native checkboxes required investigation.

ListGrid selection checkboxes had sufficient measured separation,
with a minimum clearance of 31.38 CSS pixels.

Seven editor cases required review because the boolean input was
too close to the adjacent presence disclosure. The minimum measured
clearance was -2.5 CSS pixels.

## Resolution

Introduce localized spacing between the stacked boolean editor and
its presence presentation in DocumentInput.

Reuse the existing --aur-space-1 token with a minimum spacing of
four CSS pixels.

Preserve compact presentations, native checkbox appearance, ListGrid
geometry and application behavior.

No new public design tokens are introduced.

## Regression coverage

Retain the cross-theme geometry inventory and verify the separation
of compact checkbox fixtures in editor and list scenarios.

The checks evaluate target geometry and separation rather than
imposing a universal minimum visual size on native checkboxes.

## Qualification

Docker execution: 20261227T102814Z-check-lTZCGa.

- 888 browser tests passed.
- 6 skipped.
- 0 failures.
- Execution exit code: 0.

The targeted geometry checks passed across the official themes.

No additional AI-assisted image review was required.

This qualification does not constitute a complete WCAG conformance
assessment. Independent consumer qualification remains pending.
