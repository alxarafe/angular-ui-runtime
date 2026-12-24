# Presentation family audit — 001G4B review

Basis: exact cumulative 001G4A accepted patch and the 001G4B correction. Review
of the runtime outlets, public API, registry, common CSS roles and specialized
contracts. This is source and selective evidence, not full architecture or
Showcase acceptance. Selective installed browser evidence: 001G3A 60/60;
001G3B 96/98 followed by 4/4 after its fixture-only mobile overflow fix;
001G3C 108/108; 001G3D 98/98 after the format-tolerant static assertion fix.
001G4A: 66/66 installed browser cases, including independent controlled editor
and field-frame specialization. The cumulative implementation passed
`20261215T093641Z-check-gVC9mN` (`./bin/check`, exit 0): 709 workspace unit
cases, ten optional-theme browser cases and 705 of 706 main browser cases.
The existing mobile duplicate historical-icon comparison was skipped; the
executed historical comparison passed. All seven APF archives and the
installed consumer/distribution matrix passed. This is technical acceptance of
the tested source, not complete structural or human visual approval.

## Inventory and release boundary

| Family | Existing common definition and replacement | Remaining structural work |
| --- | --- | --- |
| Fields and editors | Common value-free visual base and CSS roles; `fieldFrame` covers the shared functional field owner, password, direct selector and advanced editor outlet. Artifacts, `editors` and optional controls retain separate semantic contracts. | 001G4A adds a common typed `editor` slot for the 13 controlled keys, preserving exact owner identity, legacy type specializations and independent frames. Selective installed acceptance passed. Query-only scalar artifacts, delegated renderer internals, PASSWORD label/control structure and further common value-free inner regions remain separate. |
| Actions | Shared `visualActionLayoutStyles` and `aur-action-button`; `components.formActions`, `detailRowActions`, `detailCollectionActions`, list query/pagination/body and summary own their respective actions. | 001G3B implements one passive action-face slot across neutral ordinary owners. Full typed group replacement and admission remain separate; do not treat their complete contracts as interchangeable. |
| Outer surfaces | Common visual roles `aur-surface-frame`, `aur-surface-raised`, `aur-surface-inset`; 001G2D panel slot; 001G3A adds common `surface` for panels, forms and both grids. | 001G3A selective installed acceptance passed. Inner group, section, tab and dialog surfaces are not automatically replaced by this slot. |
| Form and grid interior | Common `FormFrame` and table visual styles. Typed form group, section, tabs, body, text and action ports; six typed list/detail interior ports. | List and detail table bodies have different contracts (read-only rows/selection vs retained keyed editor fragments). General structural table specialization is not proven. Preserve those contracts; audit a common boundary rather than registering incompatible body classes indiscriminately. |
| Navigation, menus and tabs | Shell and legacy navigation artifacts; `components.menu`, `menuOverflow`, `formTabs` typed ports; shared tab roles and theme CSS. | 001G3C connects native caption regions to `navigationFace` inheriting `actionFace`, including the specialized official presenters; 108 selective cases passed. Whole menu/overflow/tab structures keep their existing distinct contracts; legacy and overflow lack exact owner identity. Shell chrome and complete interior replacement remain separate. |
| Feedback and states | Explicit shared feedback roles and semantic kind/scope; `components.feedbackMessages`, `feedbackSummary`, `presence` and `formText` have dedicated contracts. | 001G3D adds common `textFace`, child `feedbackFace` for compatible passive captions, and uses the same mount as `actionFace`. Whole typed presentations remain distinct. Message/help/summary contexts lack an exact global instance identity; visible presence state uses `access.id`. 98 selective cases passed. Never infer severity or admission from visual placement. |

## Tracked pending requirements (before complete architecture acceptance)

- **G3-TYPED-FAMILIES:** 001G4A implements the common controlled editor slot with selective evidence.
  Determine and implement the smallest compatible shared
  presentation boundary where common structural specialization remains absent.
  Reuse one sparse family resolver and local configuration; preserve typed
  context, output admission, exact values and focus. A common CSS role alone
  does not satisfy this requirement. Do not invent a port for an unrelated
  semantic responsibility merely to make the inventory uniform.
- **G3-INNER-REGIONS:** verify cumulative inheritance and exact identity on
  independent compatible regions, including field types and future members.
  Do not merge arbitrary compiled templates or bypass existing ownership.
- **G3-MANUAL:** focused installed and independent consumer acceptance is recorded
  in [CTR-09](ctr-09-composition-acceptance.md); the [form quickstart](../public/en/forms/form-quickstart.md),
  [field configuration guide](../public/en/forms/field-configuration-guide.md) and manual page guide
  document the verified public path. Actual Showcase composition, broader visual
  and accessibility review and final release verification remain open; see
  [manual composition](../architecture/manual-page-composition.md).
- **G3-REGRESSION:** cumulative automated verification passed in
  `20261215T093641Z-check-gVC9mN`. The shared single-line geometry correction
  includes PASSWORD and future native fields. Four Default/Alternative
  full-page regression references and their evidence were refreshed after
  review of the geometry change; other reference files and comparison
  thresholds were preserved. The reference manifest retains the original
  capture provenance and pending human visual approval. The HAL NR/1 loading
  caption matched the earlier feedback captures in the selective comparison.
  Integrated visual differences in Default/Alternative (including the mobile
  Apply query button state) and any remaining composition/panel differences
  require visual review; they were not used to refresh the regression bundle.
  Do not regenerate references to conceal changes.
- **G3-CONSUMER:** validate the new installed AUR artifacts in Showcase and
  refresh its outdated Cyberpunk and HAL NR/1 galleries only after acceptance.
  Do not add official theme overrides to that consumer.

## Architectural decision at this stage

The six visual families inherit from common roles. The sparse configuration
selects a component atomically per independent slot; it does not merge compiled
templates or change TypeScript superclass relationships at runtime. Preserve
one shared resolver and optional provider. Distinguish structural replacement
from the owned native editor or business protocol. The controlled editor slot
is a compatible common typed boundary; the disparate list/detail body and
menu/feedback contexts are not proven interchangeable. Do not introduce a
universal untyped component merely to close a checklist. Any still-missing
required specialization must remain tracked and be reviewed before declaring
complete architecture acceptance.

No existing typed port is removed. No claim is made that arbitrary action,
editor, menu or feedback templates can be swapped through a projecting frame.
A complete structural-family acceptance remains open until the relevant
requirements above are demonstrated, not merely described.


## Closure criteria and next verification

The purpose of centralization is consistency: a common change must not require
editing a list of unrelated member implementations. More source lines are
acceptable when they provide a real shared capability. Count independent
definitions and their consumers, and prove propagation and intentional
exceptions instead of requiring a negative line-count delta.

The current shared selection boundary is `ThemeResolver.selectPresentationSlot`
with one sparse resolution function and one optional scoped provider. Frames
and controlled editors retain their different contracts; action, navigation,
text and feedback faces share one passive mount. Existing typed ports remain
responsible for admission, focus and their functional context. This is not a
second theme registry or a universal untyped renderer. The official themes
retain their existing visual identity; no per-member registrations are needed
to consume an existing common slot.

The complete `./bin/check` passed for the cumulative implementation; this is
not a waiver of outstanding capability requirements. Keep
`G3-TYPED-FAMILIES` and `G3-INNER-REGIONS` open: whole list/detail bodies,
whole menu and feedback contracts, query-only scalar editor selection and
exact identities absent from older contexts are not equivalent to their shared
frames or captions. Address a real missing shared boundary without forcing
incompatible contexts into one type. Do not declare complete structural
acceptance or defer a required capability solely because the suite passes.

Retain the successful run with its original source and package provenance.
Verify actual integrated captures and manual documentation in the installed
consumer. A new byte reproducibility claim requires two independent builds
with identical source/provenance; the previous reproducibility report is
historical evidence. The separate Showcase acceptance and gallery refresh
remain mandatory.
