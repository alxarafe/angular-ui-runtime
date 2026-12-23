# Functional editor extraction (AUR-THEME-EDITOR-001B)

Baseline: `bd70f77556363b78b11164f9cc3ff9d12e6bdbba`. This is an internal extraction,
not approval or implementation of the editor presentation ports discussed in
[theme presentation architecture](../public/en/themes/theme-presentation.md).

## Ownership and scope

- `editor/input-behavior.ts` owns pure exact text/choice/native projections,
  checkbox admission, restrictions and scalar/lossless selector channel choice.
- `editor/field-edit-mode.ts` owns the existing ordered dispatch/admission rules.
  It preserves `presentationOnly` and the separate optional-control branch.
- `document-control-binding.ts` retains resolver/capability negotiation and adds
  pure admission against the current exact domain and canonical DOM indexes.
- Hosts retain effects, ViewContainerRef operations, output binding lifetime,
  retiringContext, native element reads/writes, focus, touched and paging events.
  `native-time.ts`, DocumentSession, public exports, ThemeDefinition and all
  presentation templates/styles remain unchanged.

No helper caches or separately stores editing inputs. The same session, immutable
state core, validator, optional-control engine and outward intent adapters remain
authoritative. These modules are internal; consumers do not import their source paths.

## Characterization and correction

`tests/editor-behavior.test.mjs` first characterized host projection, envelope
distinctions, selector channels, DATE/TIME event admission and native reconciliation
before production extraction. It additionally exercises the extracted functions,
query dispatch, exact finite domains and retired component/current-request rejection.
Tests cover large numeric strings, invalid exponent drafts, Unicode, newline spelling,
raw matching a choice, null/false/text false and readonly/disabled/busy distinctions.

The new optional-selector regression failed on the unchanged baseline behavior:
index `1.5` passed its range/string checks and emitted `{kind:'value', value:undefined}`.
The focused correction adds integer admission. It is an explicit pre-existing bug
fix within event admission, not an intended change to valid editor behavior.
The regression log is `artifacts/editor-001b-characterization.log`.

Final acceptance review reproduced a separate pre-existing domain-admission defect:
Array.some skipped sparse-array holes, so an invalid finite domain could normalize
with undefined options. Admission now examines the dense Array.from projection,
rejecting holes in definitions, renderer domains, instance requests and capability
results. The regression is in `tests/optional-controls.test.mjs`; its failing
pre-correction log is `artifacts/editor-001b-review/sparse-domain-reproduction.log`.
This changes malformed configuration rejection only, not valid domains, APIs or
the editor extraction semantics.

`tests/browser/specs/editor-extraction.spec.mjs` checks installed APF components:

- Deferred change/click events on destroyed optional-renderer DOM do not edit the
  current document or emit events after replacement.
- Forged fractional/noncanonical neutral option tokens restore the actual selected
  option, preserve focus and leave session state/event counts unchanged.
- ListGrid query inputs remain scalar artifacts with no document/presence UI;
  exact strings, retained nodes, focus and compatible caret survive a theme change.

Existing scalar, optional, selector, form/grid, nested-document, touched, save,
feedback, regional and five-theme suites remain required. Use focused Docker tests
and the applicable final `./bin/check` under the [verification policy](verification-policy.md).
Review the complete diff and run
`git diff --check` against main. Preserve existing visual references.

## Remaining boundary for EDITOR-001C

The following paragraphs record the B boundary. C2A subsequently implements
binding/mount/surface lifecycle infrastructure and optional identity propagation;
the [current editing contract](../public/en/forms/contracts/editor-bindings.md#editing-identity-and-lifecycle-aur-theme-editor-001c2a)
supersedes those identity gaps. Public presentation ports and generic focus/
reconciliation remain pending. C2A regressions are in `editor-lifecycle.test.mjs`,
the editor binding type fixture and installed-APF `editor-lifecycle.spec.mjs`;
existing selector, optional, scalar, document and five-theme suites remain required.

The existing component-generation/domain guards and Angular output cleanup are
not a uniform public editing-lifetime protocol. A live same-type renderer's scalar
output has no captured binding/session identity; a session replacement with reused
IDs cannot be distinguished universally. No new token/API or silent lifecycle
policy is introduced here. C must separately approve that contract and test queued
edits against changed identities without discarding legitimate rapid input.

Focus/reveal still relies in part on existing native controls/IDs. New public focus
roles, presentation substitution, resource lifetimes and generic reconciliation
belong to C. Native DATE and TIME retain their documented distinct ignored-event
policies; a common helper does not broaden native precision or localize editing.
TEXT/BINARY textarea CR/CRLF behavior, arbitrary third-party renderer obligations
and non-Chromium/assistive-technology limits remain unchanged. No WCAG certification,
visual redesign or presence-presentation replacement is claimed.
