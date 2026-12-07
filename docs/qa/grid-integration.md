# Combined external grid presentation (AUR-THEME-GRID-001H)

The private installed-APF testbed at `?scenario=grid-integration&i18n=1` mounts
three independent application probes under the same runtime and theme service:
controlled list ports, the parent form with detail collections, and the document
session with feedback. It reuses their public components and application-owned
state. `grid-integration-external` registers the six external presentations in
one theme; the two single-body themes and Default provide partial and complete
fallback comparisons. This is a QA theme, not a distributed theme package.

The focused browser spec exercises:

- Independent resolution of all six ports in the same document, exact query
  and detail values, native retained editor identity, logical focus, caret,
  optional control identity, disabled fields, and narrow viewport layout.
- Query apply, paging, controlled selection, activation, move/add/remove and
  retirement of captured callbacks after a complete theme swap. List and detail
  application state must not cross; the document session remains independent.
- Runtime language changes, retained draft/editor identity, and typed-path
  feedback reveal while both grid bodies and all action ports are overridden.

Run `tests/browser/specs/grid-integration.spec.mjs` in the installed-APF
Chromium desktop and mobile projects alongside the earlier focused grid, form,
feedback and retention specs. The acceptance run belongs to 001I. Neither this
scenario nor a passing Chromium run is a general accessibility certification,
external implementation certification, package publication or visual redesign.
