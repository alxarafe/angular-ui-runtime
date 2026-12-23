# Feedback presentation acceptance (AUR-THEME-FEEDBACK-001I)

This scope covers the independent feedback presentations implemented in
AUR-THEME-FEEDBACK-001. It records acceptance requirements, not an executed
full-check result. The public semantic feedback and navigation contracts remain
in force; this milestone introduces no new validation or editing engine.

| Port | Specialized contract | Neutral presentation |
| --- | --- | --- |
| `feedbackMessages` | [Passive messages](../public/en/feedback/contracts/feedback-messages-presentation.md) | Localized text for field, row, collection and four operational scopes |
| `feedbackSummary` | [Interactive summary](../public/en/feedback/contracts/feedback-summary-presentation.md) | Named groups, text, empty states and native navigation buttons |

Both entries are independently optional, with active/Default/neutral resolution.
Default exports the neutral components; the runtime does not depend on Default.
Private outlets, gates and projections are not consumer APIs. The external QA
implementations use installed public APF exports and are not distributed themes.

## Functional boundaries

The passive port receives immutable localized text and optional semantic origin,
not document values, typed paths, editing authority or a validation protocol.
The host retains visibility, accessible IDs, description references and existing
announcement policies. Order, duplicates, literal text and explicit empty
semantic arrays retain their established meaning. Row messages remain in the
retained fragment and collection messages outside the replaceable detail body.
The four operational scopes use the same passive boundary without inventing
validation origins or additional live regions.

The interactive port receives localized groups and opaque snapshot-local action
IDs, not document paths or a reveal callback. The gate rejects retired,
unavailable and busy requests; admission is not navigation success. The host
retains the public `FeedbackSummary` API, actual typed-path reveal, deduplication,
explicit return focus and the single atomic result announcement. Theme or language
changes must not edit data or run validation. Logical focus restoration is scoped
to the same feedback/reveal snapshot and must yield to successful reveal or
independently moved focus. The existing readonly input contract still applies.

## Required coverage

- B/E: registration, independent fallback, immutable projections, public types,
  Default exports and guarded summary action lifetime in the Node suites
  `feedback-messages-presentation` and `feedback-summary-presentation`.
- C/D: field/selector, row and collection messages; semantic precedence, retained
  anchors, exact drafts, keyed removal and real reveal in `feedback-messages`,
  `detail-feedback-messages` and the existing feedback/editor/i18n suites.
- F: `feedback-summary-presentation` and `feedback` browser suites for actual
  navigation, logical focus, duplicate and stale requests, busy transitions,
  language refresh and stable status; neutral fallback remains available without
  a theme registry.
- G: `operational-feedback` Node and browser suites for selection, loading,
  optional-control fallback and summary result; existing grid, optional editor
  and i18n suites remain in force.
- H: [combined feedback integration](feedback-integration.md) exercises both
  feedback ports with all six grid ports in installed APF. Independent fallback,
  accessible anchors, real typed reveal, exact state, focus and retired requests
  are checked on desktop and mobile, alongside the existing grid integration.

## Full verification and evidence

Run `./bin/check` once on the final reviewed source state, following the
[verification policy](verification-policy.md). Require formatting, TypeScript,
Node tests, seven APF archives (runtime, facade and five themes), distribution
and installed-consumer/registry checks, Chromium desktop/mobile and the existing
versioned visual references. Inspect the final accepted manifest, fixed source
snapshot and command results, browser reports, package and distribution receipts,
and visual capture/comparison evidence together. Record actual test counts,
intentional skips, source provenance and any exceptions. Do not equate the
focused development runs or a compatibility export with acceptance of the full
snapshot. A failed or missing check remains open; use targeted corrections and
review rather than automatically repeating the full run. Do not recapture or
approve references to make a regression pass.

## Deliberate limits

No new validation, document state, notification, save-status or dialog system;
no official theme artwork or visual redesign; no consumer repository changes,
version/dependency/lockfile edits or visual reference replacement. This scope
establishes structural replacement at the two documented ports, not unrestricted
replacement of every internal host, arbitrary external implementation conformance,
accessibility certification, independent byte reproducibility or publication.
