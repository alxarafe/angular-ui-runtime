# External controlled editor conformance (AUR-THEME-CONFORMANCE-001C)

This increment extends the installed-package [artifact fixture](theme-conformance-artifacts.md)
with a separate controlled editor presentation registered for all thirteen public keys.
It addresses the remaining EDITOR-001D boundary without replacing a functional host,
adding a registry, or importing runtime source paths. Its presentation uses its own
markup and styles, not `AurEditorValuePresentation` or any official theme renderer.
`AurEditorRendererOutlet` mounts host-selected renderer attachments through the public
contract; it is not a visual presentation or a second resolver. The fixture reuses
B's independent base artifacts, with a paged-choice-aware ENUM renderer, and registers
one finite optional boolean control.

## Acceptance matrix

The installed `FormComposition` supplies the actual scalar and lossless routes.
`editor-conformance.spec.mjs` verifies all thirteen keys in both channels through
both advanced and facade providers, in desktop and mobile Chromium. The common
presentation exercises text, multiline, checkbox, selection, native DATE/TIME,
renderer attachment and paging surfaces. Scalar BINARY is display-only, while
lossless BINARY exposes raw text. Exact numeric/temporal text and typed paths are
asserted without conversions. An explicit single native input observation avoids
assuming a count from a multi-event browser automation action. All edit events and
page intents are compared against application-owned projections.

The fixture separately checks logical focus and draft survival when only the editor
presentation changes, rejection of captured observations after theme or binding
retirement, optional fallback selection and reconciliation of an invalid token,
paging admission and language changes. Permission tests require no admitted edit
on blocked native observations. The same artifacts remain active when controlled
editors fall back to Default. The fallback is intentional, not evidence of full
external theme composition. Existing editor, presence, selector, validation and
artifact tests remain authoritative regression coverage.

This is a technical test fixture, not a visual design or a general certification
of external themes. It does not settle combined structural composition, retained
application slots, list/grid interactions, official icon integration or WCAG
conformance. No production source, package version, dependency, lockfile, reference
image or consumer application is changed. Review the diff and run focused installed
APF browser checks before a local commit. Full `./bin/check` remains reserved for
separately authorized final milestone acceptance.
