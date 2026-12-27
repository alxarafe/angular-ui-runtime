# AUR-LIST-GRID-RESPONSIVE-001

## References

- L4B-AUR-FB-011
- AAA-QA-FB-001

## Root cause

Inherited overflow-wrap: anywhere introduces emergency line-breaking
opportunities into intrinsic minimum column sizing. Under constrained
horizontal space, the automatic table layout compresses columns instead
of using the available local scrolling region.

The neutral grid styles and Default presentation role previously inherited
this wrapping policy when no explicit grid token was supplied.

The defect affected all five official themes. Theme typography, spacing
and control geometry influenced its severity. High Contrast exhibited
the most severe fragmentation.

## Resolution

Use break-word as the default grid cell wrapping policy, preserving
explicit public token overrides.

Preserve automatic table layout, natural wrapping, localized horizontal
scrolling, native table semantics and keyboard navigation.

Do not impose a universal minimum table width or require consumer
overrides.

Both ListGrid and DetailGrid are covered.

## Mobile measurements

Viewport: 390 CSS pixels.

Comparison between explicit anywhere and the corrected inherited policy.
This reproduces the previous effective wrapping behavior, rather than
executing the previous published binary.

- Default: minimum column width 34 to 99 px; table height 359 to 196 px.
- Alternative: minimum column width 34 to 99 px; table height 359 to 196 px.
- Cyberpunk: minimum column width 34 to 99 px; table height 370 to 202 px.
- Vintage: minimum column width 36 to 101 px; table height 429 to 197 px.
- High Contrast: minimum column width 34 to 109 px; table height 603 to 225 px.

All five themes preserve the document viewport width while providing
localized horizontal scrolling when required.

Compact tables remain responsive without unnecessary scrolling.

## Regression coverage

- All five official themes.
- Desktop and mobile viewports.
- ListGrid and DetailGrid.
- Short and long text, unbroken strings and numeric values.
- Selection and action control geometry.
- Explicit public wrapping token overrides.
- Local scrolling and keyboard access.
- Compact tables without unnecessary overflow.

Previous coverage did not sufficiently distinguish the absence of
document overflow from actual column readability.

## Qualification

Docker execution: 20261226T100512Z-check-9ZoC4H.

- 878 browser tests passed.
- 6 skipped.
- 0 failures.
- Execution exit code: 0.

Thirty JSON reports and twenty screenshots were reviewed across the
five official themes.

Official theme qualification is complete for this correction.
Independent consumer qualification in Triple A remains pending.

## Governance

Future defects reported by consumers or external themes require
equivalent reproduction attempts across all official themes, including
analysis of root causes, triggers, masking factors and missing coverage.

Prefer reproducible instrumental and automated visual verification.
Reserve manual or AI-assisted image review for relevant differences
that cannot be evaluated reliably through automated checks.

Alternative collection presentations remain a separate architectural
initiative under AUR-COLLECTION-PRESENTATION-001.
