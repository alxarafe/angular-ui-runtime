# Combined external feedback presentation (AUR-THEME-FEEDBACK-001H)

The private installed-APF testbed at
`?scenario=grid-integration&i18n=1&aggregate-feedback=1&summary-probes=1`
reuses the three existing application probes under one theme service.
`feedback-integration-external` composes both feedback ports with the six
external grid ports. `grid-integration-external` retains the same six grid
implementations but omits both feedback ports, exercising independent fallback
without replacing the grid bodies or actions. All components consume public APF
exports. The grid fixture uses its existing QA Default with application-owned
optional renderers; the separate feedback and selector specs cover the facade
with the packaged Default. No production theme, package declaration or runtime
contract is changed by this unit.

The focused browser spec exercises:

- Concurrent external field, row, collection, list-selection, list-loading,
  summary-status and interactive summary rendering with the existing grid ports.
- Retained message anchors, exact values, editor identity and focus; language
  changes in both presentations without application edits or validation reruns.
- Real typed cell reveal, stable atomic status, rejection of captured callbacks
  after retirement, and pending navigation through a combined theme swap.
- Independent application state and absence of unexpected events or requests.

Run `feedback-integration.spec.mjs` in the installed-APF Chromium desktop and
mobile projects together with the existing focused feedback and grid integration
specs. Individual selector and optional-control fallback cases remain covered by
`feedback-messages.spec.mjs` and `operational-feedback.spec.mjs`. These are
functional probes, not a general external implementation or accessibility
certification. Full milestone acceptance remains in unit I.
