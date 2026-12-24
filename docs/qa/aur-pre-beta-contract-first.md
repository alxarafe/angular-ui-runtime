# AUR pre-beta delivery: contract first

Decision agreed on 2026-12-15, after the transversal architecture audit was
merged in PR #100 (`f8fc28708489e0b2aca9ae6f5ba0495d4ccd55ba`). This decision
supersedes the candidate execution order in the
[original audit](aur-pre-beta-audit-001a.md), not its findings or evidence.
The 39 findings and 12 candidate work packages remain traceable. None is
closed or waived merely by changing delivery priorities.

## Objective and public boundary

Publish a usable, documented and verified initial `0.9.0-beta.1` distribution
for real declarative forms, lists and editable documents. The public contract
includes exports, types, inputs, outputs, semantic values, restrictions,
admission rules, accessible behavior, documented extension points and
observable state/focus guarantees. It applies to application consumers and
external theme authors. A public extension point is not private merely because
it concerns presentation.

Treat private implementation as a black box. Its internal class hierarchy,
mounting mechanics, duplicated code and CSS organization may evolve without
changing the public contract. Shared structural presentation work is a release
blocker only to the extent that an agreed public capability or guarantee is
missing or broken. Do not add speculative ports or redesign working internals
to satisfy an architectural checklist. Preserve existing behavior and tests.

First establish the versioned beta contract by reconciling historical approved
requirements, current public exports, implemented behavior, manuals and actual
verification evidence. Distinguish defined, implemented, tested and documented
capabilities. Neither an old 1.0 roadmap nor an export alone establishes first
beta acceptance. Any decision to defer an agreed public requirement requires an
explicit scope decision and a traceable issue, not silent removal.

## Classification and urgency

| Classification | Treatment |
| --- | --- |
| Integrity or unsafe admission defect | Stop affected delivery; correct immediately, test the affected boundaries and verify the fix. |
| Missing or broken agreed beta contract | Block the first release until resolved and documented. |
| Contract or manual gap discovered in real adoption | Prioritize the next beta according to impact; integrity defects remain immediate. |
| Private refactoring, duplication or optimization without contract risk | GitHub issue; not a beta blocker. |
| New capability outside the agreed contract | GitHub issue; assess against real consumer needs. |

A defect inside the black box is not deferrable if it threatens a public
invariant. This applies also to accessibility, data ownership, security-relevant
admission and stable identities. A visual defect can be blocking if it prevents
required use. A known defect must not be reclassified as internal solely to
release sooner.

## Integrity gates

Before the first beta, audit the real document and action submission paths,
not just the disabled state of a button. Exercise invalid fields, malformed
validation definitions, collection constraints required by the agreed contract,
invalid raw drafts, null/absent/empty distinctions, exact numeric and temporal
values, stale row/field/action identities, disabled and read-only contexts,
concurrent requests, authoritative outcomes and retained drafts across supported
presentation/language changes. Verify that invalid data cannot reach the
adapter through an admitted AUR submit. Check every exposed submission route
against the documented ownership and validation boundaries.

A pending authoritative check is distinct from valid, invalid and definition
error. Permit it only under the explicit documented protocol; never treat an
invalid local value as pending or claim that admission means persistence or
server authorization. Verify the policy for action parameters independently
from whole-document submission. Where a caller owns transport or invokes an
API directly, AUR cannot enforce backend authorization or validation; consumers
must use the public admission contract and servers must validate independently.
Do not advertise AUR as a security boundary for arbitrary consumer code.

Any discovered integrity defect interrupts ordinary feature/refactoring work.
Capture a regression test, scope and evidence; fix and validate under the
existing working agreement, without bypassing separate release authorization.

## Audit disposition and issue tracking

Reclassify all 39 original findings individually, preserving their IDs and
relations to B01–B12 and the historical G3 requirements. Record the source
contract, observable impact, evidence, decision (blocker, defect, documentation,
internal improvement, future capability or further investigation), target
milestone and issue or implementation reference. For unimplemented or partly
implemented requirements, record the corresponding missing or incomplete manual
page. A GitHub issue is a durable follow-up, not evidence of implementation.
Search existing issues before creating new ones and link duplicates to one
canonical issue. Issue creation and labels must follow repository conventions
and authorized scope; this document does not create any issues.

The B01 dropdown dismissal candidate is paused pending this classification:
check the agreed interaction contract and user impact before changing it.
B04 and B10 are presumptively private improvements, except any concrete
contract defect. B02–B03 and B05–B09 must be assessed at their public boundary;
no blanket implementation or blanket deferral. B11 (historical requirements)
and B12 (combined automatic, mixed and manual composition) are priority inputs
to the initial beta contract and acceptance.

## Consumer-driven evolution towards ARP

- **Showcase:** public demonstration and visual/functional reference consumer.
  Use the public API, never private selectors or official-theme overrides.
- **Independent application consumers:** real-world validation
  of declarative forms, editing, grids and the developer/AI documentation.
  Integrate the published distribution using public exports and documented
  contracts; record real gaps instead of depending on private AUR internals.
- **ARP:** long-term architectural objective. Use the resulting general,
  independently usable AUR contract for metadata-driven presentation and
  declarative business interfaces. Consumer-specific requirements must be
  generalized, not encoded as application-specific runtime behavior.

No implementation in external applications or ARP is authorized by this decision.
Do not require external consumers or ARP to change before the first publication.
Showcase's autonomous published-package installation remains a separate
consumer verification milestone.

Use successive prerelease versions (`0.9.0-beta.1`, `0.9.0-beta.2`, etc.)
according to the approved versioning policy. Document changed contracts,
compatibility and migrations; keep published packages and dependency pins
consistent and reproducible. A future `1.0.0-beta.1` is a candidate for
stabilization, not a promise of stable API. Only a separately accepted 1.0
release after real consumer experience and ARP-oriented contract validation
establishes the stable compatibility commitment. Deferred architectural issues
can then be tackled against the stable public contract and regression suite;
urgent integrity fixes are never postponed until 1.0.

## CTR-07 and CTR-08 integrity checkpoint (2026-12-16)

Reviewed integration base: `cf115b27882f27993dc42b44b8de582c8aba2885`
(PR #119). The following identified corrections are merged. The recorded focused
run manifests report success and exit code zero; their retained log hashes and
counts were checked. They are not complete acceptance manifests.

| Correction | PR | Scope | Focused execution | Passed |
| --- | --- | --- | --- | ---: |
| CTR-07-INTEGRITY-001 | #110 | Data-only action catalogue admission | `20261215T194348Z-test-j0E04F` | 122 |
| CTR-07-INTEGRITY-002 | #112 | Detail action document and row lifetimes | `20261215T200553Z-test-ieeidm` | 130 |
| CTR-07-INTEGRITY-003 | #113 | Form action document lifetime | `20261215T202134Z-test-P5pWM7` | 95 |
| CTR-07-INTEGRITY-004 | #114 | Current parent ownership for structural grid actions | `20261215T204744Z-test-lK5SiR` | 84 |
| CTR-07-INTEGRITY-005 | #117 | Current parent ownership for cell intents | `20261216T081910Z-test-mraxa4` | 80 |
| CTR-07-INTEGRITY-006 | #119 | Current parent ownership for automatic and manual field intents | `20261216T084224Z-test-BJprti` | 84 |
| CTR-08-INTEGRITY-001 | #115 | Preservation of admitted declarative metadata | `20261215T210039Z-test-AdnRlZ` | 76 |
| CTR-08-INTEGRITY-002 | #116 | Canonical typed path admission and diagnostics | `20261215T211406Z-test-Txi3pk` | 146 |

Total: 817 passing focused test executions across these eight runs, with
potentially overlapping coverage, not 817 distinct tests. CI-only corrections
#111 and #118 are separate. The main-branch CI run 49753688220 failed on the
Cyberpunk mobile navigation focus test; #118 addresses the test's responsive
transition synchronization. The reviewer reported ten passing focused browser
repetitions after that correction. Integrated acceptance of the later state
is still pending at this checkpoint (run 49761920493).

The listed implementation corrections are complete as scoped increments. This
checkpoint does not establish exhaustive CTR-07/08 contract coverage or close
the original audit findings indiscriminately. Carry forward:

- CTR-09 and combined installed-package/independent consumer acceptance: exercise
  automatic, mixed and manual composition, actual scalar/lossless/paging/touched
  output admission, current parent restrictions, placement changes, replaced
  documents and rows, focus, retained drafts and live configuration. Preserve
  legitimate interactions; the new owner checks need integrated coverage, not
  only direct tests of the parent admission callbacks.
- Consumer manual and Showcase: document and demonstrate binding the current
  `DocumentEditorSnapshot.editingIdentity` to `FormComposition.editingIdentity`
  where using the document adapter. Verify lifetime retirement through the public
  contract. Do not imply that manually supplied identities arise automatically.
- Reconcile `MANUAL-COMPOSITION`, `SHOWCASE-MANUAL-PAGES` and `MANUAL-ACCEPTANCE`
  in the [manual composition register](../architecture/manual-page-composition.md),
  along with the remaining original findings and existing issues. Do not mark
  capabilities implemented or documented merely because their pending work is
  listed here. Preserve independent consumer and final release gates.

Continue with CTR-09 while tracking integrated CI and addressing any newly
identified integrity defect immediately. The agreed [incremental acceptance
policy](verification-policy.md#pre-beta-incremental-acceptance) permits scoped
merges without waiting for every full CI run, but does not permit publication
without full acceptance of the release state.

## CTR-09 composition checkpoint (2026-12-16)

The [focused composition acceptance report](ctr-09-composition-acceptance.md)
records PRs #122–125 and the external consumer execution on the merged #125
base. Representative automatic, mixed and manual forms, permission and identity
admission, optional controls, ephemeral password entry and live configuration
have installed browser evidence. The [form quickstart](../public/en/forms/form-quickstart.md),
[field configuration guide](../public/en/forms/field-configuration-guide.md) and exact disposable
consumer source close the scoped documentation obligations. The historical
CTR-07/08 checkpoint above is retained, not reclassified as exhaustive acceptance.

Carry forward actual Showcase adoption, broader manual visual/accessibility
review, release documentation and distribution, and complete verification of
the exact beta release. Keep all unaddressed audit findings and issue obligations
open. Do not repeat valid focused tests merely to close documentation.

## Execution order and acceptance

1. Establish the initial beta contract and classify the original findings.
2. Audit restrictions, validation, submission and other integrity guarantees;
   correct any discovered blocker immediately within its authorized scope.
3. Register remaining defects, missing capabilities and documentation, or
   internal/future work in issues; resolve agreed beta blockers.
4. Complete and verify developer and AI-facing manuals, including public-only
   examples of manual, mixed and automatic composition. Explain ownership,
   validation, action admission, themes, i18n and limitations. Do not mark
   unimplemented capabilities as available.
5. Review and accept the actual seven-package distribution under the
   [verification policy](verification-policy.md), including installed consumer
   and compatibility evidence. Obtain separate publication authorization.
6. Validate autonomous Showcase installation and undertake separately
   authorized integration in real applications; evolve subsequent betas
   from concrete findings. Continue preparing the generic contract for ARP.

Use the existing Docker-only workflow, focused checks, external diff review,
explicit full acceptance, evidence provenance and separate local commit,
push, PR, merge and publication decisions. No Codex. No version, dependency,
lockfile, baseline or consumer change is made by this documentation decision.

The next task is the initial beta contract inventory and disposition matrix,
with an integrity-first review. Do not start the previously proposed B01
implementation automatically. Existing reports retain their original evidence;
this policy does not certify any additional functionality or acceptance run.
