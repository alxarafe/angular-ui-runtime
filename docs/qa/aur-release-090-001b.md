# AUR 0.9 release contract disposition — 001B

Source: `eae465a656c501b05cf0bcbeb0049ba32d91b083`; static review of the archived source and existing reports. This is a preliminary disposition, not release acceptance or an authorization to defer agreed requirements. No new execution evidence is claimed. Historical findings and B references are preserved in the [original audit](aur-pre-beta-audit-001a.md).

## Individual register

Scope gate means resolve historical G3/approved beta scope before publication; a missing agreed capability blocks release. Later issue means candidate private work, conditional on no public invariant being affected. Release review means verify documentation against the actual candidate. Each row ID is a local tracking reference; remote issues have not been reconciled or created. The linked contract is also the required manual update location for any eventual capability change; add consumer examples where applicable.

| ID | Historical work | Disposition | Target | Contract / manual | Assessment |
| --- | --- | --- | --- | --- | --- |
| FIELD-01 | B03 | Scope review | Scope gate | [editor-presentations.md](../public/en/forms/contracts/editor-presentations.md) | Common label content port not established; distinguish semantic labels from replaceable faces. |
| FIELD-02 | B05 | Scope review | Scope gate | [list-query-presentation.md](../public/en/composition/contracts/list-query-presentation.md) | Documented query exception; confirm whether shared editor specialization is required. |
| FIELD-03 | B02 | Scope review | Scope gate | [feedback-messages-presentation.md](../public/en/feedback/contracts/feedback-messages-presentation.md) | Exact owner specialization remains unproven; do not infer identity from text. |
| FIELD-04 | B07 | Scope review | Scope gate | [presentation-family-specialization.md](../public/en/themes/contracts/presentation-family-specialization.md) | Whole-field structural replacement is not established by fieldFrame. |
| FIELD-05 | B03, B05, B11 | Investigation | Scope gate | [editor-presentations.md](../public/en/forms/contracts/editor-presentations.md) | CTR-09 tests representative renderers, not arbitrary future members. |
| FIELD-06 | B03, 001D | Documented | Release review | [password-field.md](../public/en/forms/contracts/password-field.md) | Standalone native entry and presentation boundary documented; CTR-09 external evidence covers representative use. |
| ACTION-01 | B04 | Internal | Later issue | [form-actions-presentation.md](../public/en/forms/contracts/form-actions-presentation.md) | Retained mounting duplication is not itself an admission defect; preserve CTR-07 lifetime gates. |
| ACTION-02 | B06 | Scope review | Scope gate | [presentation-family-specialization.md](../public/en/themes/contracts/presentation-family-specialization.md) | Passive actionFace does not establish a common structural action group. |
| ACTION-03 | B02 | Scope review | Scope gate | [feedback-summary-presentation.md](../public/en/feedback/contracts/feedback-summary-presentation.md) | Exact summary owner specialization remains open. |
| ACTION-04 | B06, B11 | Investigation | Scope gate | [document-actions.md](../public/en/composition/contracts/document-actions.md) | Purpose-specific faces require an agreed observable use case. |
| ACTION-05 | B03, B06, B11 | Investigation | Scope gate | [form-actions-presentation.md](../public/en/forms/contracts/form-actions-presentation.md) | CTR-07/09 admission evidence does not establish future-family propagation. |
| ACTION-06 | 001C, 001D | Documented | Release review | [document-actions.md](../public/en/composition/contracts/document-actions.md) | Admission and parameter contract exists; consumer example order-business-actions.md and manual composition guide must remain aligned. |
| SURFACE-01 | B04 | Internal | Later issue | [form-container-presentation.md](../public/en/forms/contracts/form-container-presentation.md) | Retained mounting refactor only with demonstrable benefit and preserved focus. |
| SURFACE-02 | B07 | Scope review | Scope gate | [presentation-family-specialization.md](../public/en/themes/contracts/presentation-family-specialization.md) | Inner regions are not automatically structurally replaceable. |
| SURFACE-03 | B03 | Scope review | Scope gate | [common-presentation-roles.md](../public/en/themes/contracts/common-presentation-roles.md) | Common heading/legend specialization coverage remains open. |
| SURFACE-04 | B07, B10 | Investigation | Scope gate | [form-composition.md](../public/en/forms/contracts/form-composition.md) | Separate responsive guarantees from private layout implementation. |
| SURFACE-05 | B11 | Investigation | Scope gate | [theme-composition-v1.md](../public/en/themes/contracts/theme-composition-v1.md) | Dialog CSS does not establish a window manager requirement or implementation. |
| SURFACE-06 | B12, 001D | Documentation review | Release review | [form-container-presentation.md](../public/en/forms/contracts/form-container-presentation.md) | Manual composition guide describes existing panel/surface specialization; independent surface examples still require coverage review. |
| GRID-01 | B08 | Scope review | Scope gate | [grid-composition.md](../public/en/composition/contracts/grid-composition.md) | Separate installed list/detail body ports do not establish shared structural replacement. |
| GRID-02 | B03, B08 | Internal | Later issue | [grid-composition.md](../public/en/composition/contracts/grid-composition.md) | Header duplication alone is private; any shared public specialization gap belongs to GRID-03. |
| GRID-03 | B03 | Scope review | Scope gate | [common-presentation-roles.md](../public/en/themes/contracts/common-presentation-roles.md) | Grid text-face coverage remains open. |
| GRID-04 | B08 | Investigation | Scope gate | [list-query-presentation.md](../public/en/composition/contracts/list-query-presentation.md) | Check display-only and query presentation boundaries without changing scalar semantics. |
| GRID-05 | B10 | Internal | Later issue | [grid-composition.md](../public/en/composition/contracts/grid-composition.md) | Residual CSS requires effective-selector evidence before removal. |
| GRID-06 | B11 | Investigation | Scope gate | [ui-runtime-v1.md](../contracts/ui-runtime-v1.md) | Historical scope of resizing, column configuration, virtualization, drag/drop, spreadsheet and hierarchy must be reconciled individually. |
| GRID-07 | 001C, 001D | Documentation corrected | Release review | [grid-composition.md](../public/en/composition/contracts/grid-composition.md) | Replace superseded session/validation statements with explicit host versus adapter boundary. |
| NAV-01 | B01 | Repository accepted | Release review | [menu-presentation.md](../public/en/navigation/contracts/menu-presentation.md) | Controlled outside dismissal implemented; see [001F](aur-nav-dismissal-001f.md). |
| NAV-02 | B01 | Repository accepted | Release review | [menu-presentation.md](../public/en/navigation/contracts/menu-presentation.md) | Controlled terminal dismissal implemented; see [001F](aur-nav-dismissal-001f.md). |
| NAV-03 | B01, B11 | Investigation | Scope gate | [menus.md](../public/en/navigation/contracts/menus.md) | Kind and placement independent; presentation-exclusive expansion exists; further policy needs scope decision. |
| NAV-04 | B02, B03 | Scope review | Scope gate | [menu-presentation.md](../public/en/navigation/contracts/menu-presentation.md) | Exact overflow/legacy owner specialization remains open. |
| NAV-05 | B09 | Scope review | Scope gate | [presentation-family-specialization.md](../public/en/themes/contracts/presentation-family-specialization.md) | Passive navigationFace is not shared structural replacement. |
| NAV-06 | B11, 001D | Scope review | Scope gate | [menus.md](../public/en/navigation/contracts/menus.md) | Typed mode wins over legacy; retirement is a separate compatibility decision. |
| NAV-07 | B11, B12 | Investigation | Scope gate | [form-tabs-presentation.md](../public/en/forms/contracts/form-tabs-presentation.md) | Manual owner and vertical presentation acceptance not established by CTR-09. |
| NAV-08 | 001D | Documentation review | Release review | [menus.md](../public/en/navigation/contracts/menus.md) | Navigation specialization guide exists; reconcile actual Showcase evidence and dismissal limitations. |
| FEEDBACK-01 | B02 | Scope review | Scope gate | [feedback-messages-presentation.md](../public/en/feedback/contracts/feedback-messages-presentation.md) | Exact owner identity remains open. |
| FEEDBACK-02 | B03, B11 | Investigation | Scope gate | [feedback-messages-presentation.md](../public/en/feedback/contracts/feedback-messages-presentation.md) | Application source is documented; source-specific face specialization is not established. |
| FEEDBACK-03 | B09 | Scope review | Scope gate | [presentation-family-specialization.md](../public/en/themes/contracts/presentation-family-specialization.md) | Distinct feedback ports do not establish a common structural region. |
| FEEDBACK-04 | B03 | Scope review | Scope gate | [common-presentation-roles.md](../public/en/themes/contracts/common-presentation-roles.md) | Text-face coverage overlaps FIELD-01, SURFACE-03 and GRID-03; coordinate follow-up. |
| FEEDBACK-05 | B04 | Internal | Later issue | [feedback-summary-presentation.md](../public/en/feedback/contracts/feedback-summary-presentation.md) | Mounting refactor must preserve asynchronous reveal and focus. |
| FEEDBACK-06 | 001C, 001D | Documentation review | Release review | [application-validation.md](../public/en/forms/contracts/application-validation.md) | Application source and validation boundary documented; feedback specialization guide needs completeness review. |

## Release gates and unresolved decisions

- G3-TYPED-FAMILIES (B05–B09), G3-INNER-REGIONS (B02–B03, B06–B09): scope review remains open; no blanket deferral. G3-MANUAL (B12): representative CTR-09 acceptance and manuals exist; G3-REGRESSION and G3-CONSUMER require exact release and independent consumer acceptance.
- Collection cardinality and uniqueness: [application validation](../public/en/forms/contracts/application-validation.md) explicitly excludes built-in rules and provides the evaluator boundary. Confirm historical requirements and exercise invalid collection submission via that boundary; native declarative constraints remain unimplemented, not silently waived. Update the application-validation contract and field configuration guide if scope changes.
- NAV-01/02: prioritize a focused interaction review and explicit scope decision before publication. Preserve lateral multiple expansion, exclusive dropdown siblings, Escape, native links and logical focus. Update menu contract and navigation specialization guide with any correction.
- CTR-07/08 and [CTR-09](ctr-09-composition-acceptance.md) are scoped evidence, not exhaustive integrity acceptance. Exact candidate submission, invalid drafts, stale identities, application validation, authoritative outcomes and accessible behavior remain release gates.
- Showcase reports 55 unit and 184 browser passes plus publication audit for its manual-page block; this is consumer-reported evidence on the previous local package set, not evidence for the final npm distribution. Verify actual consumer pins and fresh installation separately.
- Reconcile existing remote issues before creating any new ones; record canonical issue IDs and explicit scope decisions. No issue creation, version changes, publication or functional changes authorized here.
- Existing guides: [quickstart](../public/en/forms/form-quickstart.md), [field configuration](../public/en/forms/field-configuration-guide.md), [manual composition](../public/en/composition/manual-page-composition-guide.md). Keep missing examples and limitations visible until reviewed.

## Status

All 39 historical findings have a preliminary individual disposition. Scope-gate decisions, remote issue reconciliation, full manual review and exact release acceptance remain open. No new tests were run for this documentation change.


## 001B2 — Remote issue reconciliation (2026-12-17)

GitHub issue search returned seven open issues and two closed issues. The following references record scope, not new execution evidence or remote state changes.

| Issue | Disposition | Required evidence / manual |
| --- | --- | --- |
| [#90](https://github.com/alxarafe/angular-ui-runtime/issues/90) | Mandatory release gate; both deliverables absent in this archive | Create `docs/ai-integration.md` and `llms.txt`; link both READMEs; validate exact candidate with independent consumer using only public instructions and artifacts. |
| [#92](https://github.com/alxarafe/angular-ui-runtime/issues/92) | Open acceptance reconciliation; ACTION-06 | Compare each acceptance criterion with document-actions contract, order example and installed consumer evidence; update AI guide. |
| [#93](https://github.com/alxarafe/angular-ui-runtime/issues/93) | Open acceptance reconciliation; FIELD-06, SURFACE-06 and G3-MANUAL | CTR-09 provides scoped evidence; reconcile all five themes, accessibility and Showcase adoption against issue criteria; retain manual composition and field guides. |
| [#94](https://github.com/alxarafe/angular-ui-runtime/issues/94) | Explicit release blocker until restoration provenance is established | Verify reviewed reference bundle and exact hashes against candidate; do not regenerate or weaken references. |
| [#102](https://github.com/alxarafe/angular-ui-runtime/issues/102) | Deferred private work: ACTION-01, SURFACE-01, FEEDBACK-05 | Preserve public contracts and focus/lifetime invariants; no new public manual unless observable behavior changes. |
| [#103](https://github.com/alxarafe/angular-ui-runtime/issues/103) | Deferred private work: GRID-05 | GRID-02 is a related candidate, not explicitly covered; SURFACE-04 remains a separate scope gate. |
| [#106](https://github.com/alxarafe/angular-ui-runtime/issues/106) | Deferred private performance work | Preserve document-state semantics; document measured limits if changed. |
| [#89](https://github.com/alxarafe/angular-ui-runtime/issues/89), [#86](https://github.com/alxarafe/angular-ui-runtime/issues/86) | Closed theme issues | Closure does not replace exact candidate acceptance or #94 provenance. |

### Disposition decisions still required

- NAV-01/02: proposed release-blocking usability correction (B01); confirm scope before implementation. NAV-03 remains a separate policy review. Manual: menu contract and navigation specialization guide.
- FIELD-01/02/03/04/05, ACTION-02/03/04/05, SURFACE-02/03/04/05, GRID-01/03/04/06, NAV-04/05/06/07, FEEDBACK-01/02/03/04: retain the individual scope gates and manual links in the register above. AGENTS.md requires future-family inheritance and exact specialization where applicable; private duplication deferral does not waive these public requirements. Establish historical approved scope and evidence before deciding release versus later work.
- FIELD-06, ACTION-06, SURFACE-06, GRID-07, NAV-08, FEEDBACK-06: retain release documentation review; scoped evidence is not full closure.
- GRID-02: candidate private improvement, pending explicit tracking or scope extension of #103; no duplicate issue created here.
- Collection cardinality/uniqueness: native declarative rules remain absent; evaluator support is not equivalent. Historical scope decision and manual update remain open.

No blanket deferral of scope gates is authorized. The next steps are to reconcile #94 provenance, settle B01 and the remaining historical scope, and prepare #90 against the frozen public contract and exact distribution. Final classification and publication acceptance remain open. No remote issues were created or closed, and no new tests were executed.

## 001B3 — Reference provenance and navigation scope (2026-12-17)

### High Contrast (#94)

The maintainer's Git output identifies `9e234972d2531429c2d76ba9f43a5145405d14b6` as an ancestor of the candidate. Its scoped diff lists eight PNGs, two evidence JSON files and the general manifest (eleven paths). The scoped diff from that commit to HEAD for both High Contrast directories is empty. The omission of updated High Contrast assets is therefore no longer apparent in the candidate. The original issue describes twelve paths; exact equivalence to the original reviewed bundle is not established by this scoped output. Retain #94 as an acceptance item until that discrepancy and original reference provenance are reconciled; do not regenerate captures or change tolerances. Exact release visual checks and human visual approval remain independent gates. No remote issue was closed.

### NAV-01/02 (B01)

The historical audit and the current [menu presentation contract](../public/en/navigation/contracts/menu-presentation.md#dropdown-expansion-and-compact-account-menus) explicitly retain outside-pointer and terminal-activation dismissal as unfinished work. Exclusive sibling expansion and Escape are not substitutes for dismissal. Treat this as a proposed pre-publication usability correction, not a private refactor. The compact account popover already has outside-pointer handling; do not replace it merely for uniformity.

Acceptance scope for a separate functional task: close transient dropdowns on outside pointer and admitted terminal activation, preserve permanent lateral tree expansion, nested ancestor behavior, rejected/stale requests, native link modifiers/download/cancellation and logical focus without stealing focus from the destination. Establish the applicable presentation policy rather than inferring it from theme identity or menu placement alone. Cover desktop/mobile, keyboard and pointer, and the five official themes as applicable. Update the [menu contract](../public/en/navigation/contracts/menu-presentation.md) and [navigation specialization guide](../public/en/navigation/navigation-presentation-specialization.md); register the outstanding capability in the canonical issue tracker after duplicate review. NAV-03 remains a distinct policy question. No implementation or new tests are claimed by this documentation change.

## 001F — Navigation acceptance (2026-12-19)

The [navigation acceptance record](aur-nav-dismissal-001f.md) supersedes the
NAV-01/02 proposed scope dispositions above for repository acceptance. NAV-03
remains separate. Final distribution, independent consumer and remote issue
reconciliation remain open.


## 001B4 — First distribution scope (2026-12-19)

Source: maintainer-provided archive of `260aaf3` (PR #128). The maintainer
prioritizes an operational distribution over internal improvements. The
following is a proposed individual disposition for review, not a waiver of
previously agreed public requirements. The existing register retains the
contract/manual location for every ID.

| IDs | Proposed first-beta disposition | Condition |
| --- | --- | --- |
| FIELD-01, FIELD-03, FIELD-04, FIELD-05 | Later presentation evolution | Preserve existing semantic labels, owner identity and documented extension points; do not promise complete replacement. |
| FIELD-02 | Later presentation evolution | Retain documented query exception and scalar semantics. |
| FIELD-06 | Release gate | Installed standalone examples and #93 reconciliation. |
| ACTION-01, SURFACE-01, FEEDBACK-05 | Later private work (#102) | Preserve admission, lifetime and focus. |
| ACTION-02, ACTION-03, ACTION-04, ACTION-05 | Later presentation evolution | Preserve existing action and summary contracts; no new structural ports promised. |
| ACTION-06 | Release gate | Reconcile #92 and installed parameterized action example. |
| SURFACE-02, SURFACE-03 | Later presentation evolution | Preserve existing surface and semantic heading contracts. |
| SURFACE-04 | Split | Responsive behavior remains a gate; private layout simplification may follow. |
| SURFACE-05 | Later capability | No window manager promised by existing dialog styles. |
| SURFACE-06 | Release gate | Installed manual composition and #93 reconciliation. |
| GRID-01, GRID-03, GRID-04 | Later presentation evolution | Preserve table semantics, query behavior and exact values. |
| GRID-02 | Later private work | Confirm tracking separately or extend #103 explicitly. |
| GRID-05 | Later private work (#103) | Preserve effective styles and focus. |
| GRID-06 | Later capabilities, subject to scope review | Resize, column configuration, virtualization, drag/drop, spreadsheet and hierarchy remain individually pending. |
| GRID-07 | Release gate | Verify documented host/adapter boundary. |
| NAV-01, NAV-02 | Repository accepted | See 001F; exact distribution acceptance remains required. |
| NAV-03, NAV-04, NAV-05 | Later presentation evolution | Preserve implemented interaction policies and owner boundaries. |
| NAV-06 | Later compatibility decision | Retain legacy support and typed precedence. |
| NAV-07 | Later capability, subject to scope review | Manual owner and vertical tabs remain unproven. |
| NAV-08 | Release gate | Verify installed navigation guide and Showcase adoption. |
| FEEDBACK-01, FEEDBACK-02, FEEDBACK-03, FEEDBACK-04 | Later presentation evolution | Preserve accessible announcements, semantic content and existing owner boundaries. |
| FEEDBACK-06 | Release gate | Verify application validation and feedback guide. |

Before approving any later public capability, reconcile historical commitments
and record its issue and manual location. The existing G3 scope gates remain
open until that decision; the table does not override AGENTS.md. Collection
cardinality and uniqueness remain a separate scope gate: exercise the existing
application evaluator boundary, and do not claim native declarative support.

### Distribution sequence

1. Reconcile #94 original reference provenance; retain exact visual acceptance.
2. Reconcile #92 and #93 against their actual issue criteria and manuals.
3. Freeze the documented beta contract and prepare #90 instructions.
4. Separately authorize package versions and publication metadata for
   `0.9.0-beta.1`; inspect all seven package manifests and lockfiles.
5. Verify the exact candidate archives, compatibility, reproducibility,
   independent installed consumers (including AI-guided adoption), and full
   release acceptance. Do not substitute the previous Showcase package set.
6. Obtain explicit publication authorization and verify installation from npm.

The reported 789 browser passes and one skip support repository navigation
acceptance, not acceptance of the future versioned distribution. No new tests,
remote issue inspection, remote changes or package changes were performed in
001B4. Historical scope and original reference provenance remain blockers
until resolved; private improvements alone are not publication blockers.

## 001B5 — High Contrast reference reconciliation (#94)

The original issue requires restoration of twelve reviewed postimages from
`AUR-HIGH-CONTRAST-002-final-references.patch`, associated with accepted run
`20261212T210657Z-check-ZvjNzc`. The original restoration patch was not
recovered. The retained accepted source inventory does not match the ten
current High Contrast reference files. Exact original restoration is therefore
not established.

The later run `20261213T094016Z-check-QmAlTJ` retained the ten High Contrast
captures and evidence files under `artifacts/testbed/optional-themes/`.
Byte-for-byte comparison with the 001B4 baseline confirms all ten matches:
`date-control.png`, `time-control.png`, `full-page.png`, `viewport.png` and
`evidence.json`, for both desktop and mobile. Its execution manifest records
`status: failure`, `accepted: false` and exit code 1. This run establishes
capture provenance, not integral acceptance.

Commit `9e234972` incorporated the references together with declarative action
changes, rather than through the isolated restoration required by #94.
Commit `0920874` subsequently evolved the shared reference manifest without
changing the ten High Contrast files. The current manifest and test are not
claimed to be the original reviewed postimages.

The maintainer reported the later repository-wide check
`20261219T130343Z-check-y1Rxfb` as successful (789 browser passes, one skip),
and the focused `./bin/test visual-references` as five passes on 2026-12-19.
The focused run identifier and log were not supplied. These results support
current automated repository acceptance, not retrospective acceptance of the
failed historical run or manual visual approval.

Proposed disposition: supersede the original restoration requirement through
an explicit maintainer-approved issue resolution based on current reference
provenance and automated acceptance. Retain the historical discrepancy in the
record. Do not restore obsolete captures, regenerate references, relax
comparison tolerances or rewrite history as part of this reconciliation.

The remote issue remains open pending approval of this revised disposition.
Manual visual acceptance and acceptance of the exact versioned distribution
remain separate release gates. No runtime, reference, test or package changes
are included in 001B5.

## 001B6 — Action and manual composition issue reconciliation

The exported bodies and comments of runtime #92, runtime #93 and
[Showcase #13](https://github.com/alxarafe/aur-showcase/issues/13) establish
explicit 0.9 acceptance requirements. Keep implementation, historical scoped
acceptance and exact release acceptance separate.

### Declarative business actions (#92)

The [document action contract](../public/en/composition/contracts/document-actions.md#capability-status-and-independent-consumer-acceptance)
records the implemented root, tab, section, collection, keyed row, list and
selection origins, with typed document parameters where applicable. The issue's
001B comment records 108 focused passes; the contract records a later 142 plus
six focused passes and independent installed APF evidence (47 unit and 22
browser cases, including the corrected related-navigation locator). These are
historical scoped results, not additive unique tests or final release results.

The retained Showcase source includes `docs/order-business-actions.md`,
`tests/order-business-actions.spec.mjs`, `tests/order-list-actions.spec.mjs`
and their unit counterparts. They demonstrate selected draft inputs, keyed
price edits, exact arithmetic, controlled selection across pages, related
record navigation and consumer-owned request correlation. The browser theme
matrix includes the five official themes and Showcase Custom. Test definitions
alone do not establish execution on the final package set.

Retain transport, authoritative authorization, response validation, duplicate
request handling and stale response guards in the application. No generic
response engine or ARP transport is required in AUR. Inline list row-action
placement and real ARP integration remain separately identified capabilities;
collection-origin consumer browser coverage remains limited. Do not silently
claim these as accepted or extend the release scope without review.

### Independent fields and manual pages (#93)

[CTR-09](ctr-09-composition-acceptance.md) records 158 successful scoped test
executions, including overlapping regressions, across installed APF acceptance
increments. It covers standalone fields, exact values, permissions, retained
ownership, automatic/mixed/manual composition, live language/locale/theme,
all five official themes and native masked password entry. The independent
004 consumer used all seven local archives and strict Angular compilation.
This is not a production authentication or password-manager certification.

The retained Showcase manual-page 001G baseline and review patch contain
consumer-owned simulated login/logout, settings and access tests. The login
spec checks fictional credentials, rejection, cleared password and restricted
consultation. The maintainer reported 55 unit and 184 browser passes and a
publication audit for the completed manual-page block. The retained 001G
artifact archive contains earlier failed browser traces, not a complete final
success report; do not treat it as independent proof of those final totals.

### Remaining release acceptance

- #92: reconcile the exact installed candidate with the documented action
  examples, including rejection/correction, stable identities, keyboard/focus,
  read-only admission and the theme matrix; retain the consumer ownership limits.
- #93: reconcile actual Showcase manual pages (including About), secret handling,
  dirty-draft logout, settings and accessible behavior with the exact installed
  candidate. Preserve the existing public field engine and independent APF path.
- #90: provide minimal automatic, mixed and manual examples and the generic
  action request/response cycle using only supported public APIs.
- Showcase #13: retain unchanged official definitions, controlled Custom
  specialization, instance-local tokens/slots, bidirectional CRUD and settings
  examples; verify the exact package inventory and independent startup. Gallery
  refresh (#12) and human visual/accessibility acceptance remain separate.

No new implementation is proposed by this reconciliation. Existing scoped
acceptance need not be repeated on the same source merely for documentation.
The issues remain open until their outstanding criteria are evidenced or an
explicit revised scope is approved. No remote changes or new tests were run.

## B7: AI integration guide

The [AI integration guide](../public/en/getting-started/ai-integration.md) and [llms.txt](../../llms.txt)
provide the initial public consumer instructions for #90, linked from both entry
READMEs. The version table describes the current private snapshot, not the final
release. Update it in the versioning block and validate the instructions with an
independent AI-assisted consumer in the distribution acceptance block. Historical
CTR-09 evidence is not a substitute for that exercise. #90 remains open. No new
functional behavior, package pins or test acceptance is claimed here.
