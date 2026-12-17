# AUR 0.9 release contract disposition — 001B

Source: `eae465a656c501b05cf0bcbeb0049ba32d91b083`; static review of the archived source and existing reports. This is a preliminary disposition, not release acceptance or an authorization to defer agreed requirements. No new execution evidence is claimed. Historical findings and B references are preserved in the [original audit](aur-pre-beta-audit-001a.md).

## Individual register

Scope gate means resolve historical G3/approved beta scope before publication; a missing agreed capability blocks release. Later issue means candidate private work, conditional on no public invariant being affected. Release review means verify documentation against the actual candidate. Each row ID is a local tracking reference; remote issues have not been reconciled or created. The linked contract is also the required manual update location for any eventual capability change; add consumer examples where applicable.

| ID | Historical work | Disposition | Target | Contract / manual | Assessment |
| --- | --- | --- | --- | --- | --- |
| FIELD-01 | B03 | Scope review | Scope gate | [editor-presentations.md](../contracts/editor-presentations.md) | Common label content port not established; distinguish semantic labels from replaceable faces. |
| FIELD-02 | B05 | Scope review | Scope gate | [list-query-presentation.md](../contracts/list-query-presentation.md) | Documented query exception; confirm whether shared editor specialization is required. |
| FIELD-03 | B02 | Scope review | Scope gate | [feedback-messages-presentation.md](../contracts/feedback-messages-presentation.md) | Exact owner specialization remains unproven; do not infer identity from text. |
| FIELD-04 | B07 | Scope review | Scope gate | [presentation-family-specialization.md](../contracts/presentation-family-specialization.md) | Whole-field structural replacement is not established by fieldFrame. |
| FIELD-05 | B03, B05, B11 | Investigation | Scope gate | [editor-presentations.md](../contracts/editor-presentations.md) | CTR-09 tests representative renderers, not arbitrary future members. |
| FIELD-06 | B03, 001D | Documented | Release review | [password-field.md](../contracts/password-field.md) | Standalone native entry and presentation boundary documented; CTR-09 external evidence covers representative use. |
| ACTION-01 | B04 | Internal | Later issue | [form-actions-presentation.md](../contracts/form-actions-presentation.md) | Retained mounting duplication is not itself an admission defect; preserve CTR-07 lifetime gates. |
| ACTION-02 | B06 | Scope review | Scope gate | [presentation-family-specialization.md](../contracts/presentation-family-specialization.md) | Passive actionFace does not establish a common structural action group. |
| ACTION-03 | B02 | Scope review | Scope gate | [feedback-summary-presentation.md](../contracts/feedback-summary-presentation.md) | Exact summary owner specialization remains open. |
| ACTION-04 | B06, B11 | Investigation | Scope gate | [document-actions.md](../contracts/document-actions.md) | Purpose-specific faces require an agreed observable use case. |
| ACTION-05 | B03, B06, B11 | Investigation | Scope gate | [form-actions-presentation.md](../contracts/form-actions-presentation.md) | CTR-07/09 admission evidence does not establish future-family propagation. |
| ACTION-06 | 001C, 001D | Documented | Release review | [document-actions.md](../contracts/document-actions.md) | Admission and parameter contract exists; consumer example order-business-actions.md and manual composition guide must remain aligned. |
| SURFACE-01 | B04 | Internal | Later issue | [form-container-presentation.md](../contracts/form-container-presentation.md) | Retained mounting refactor only with demonstrable benefit and preserved focus. |
| SURFACE-02 | B07 | Scope review | Scope gate | [presentation-family-specialization.md](../contracts/presentation-family-specialization.md) | Inner regions are not automatically structurally replaceable. |
| SURFACE-03 | B03 | Scope review | Scope gate | [common-presentation-roles.md](../contracts/common-presentation-roles.md) | Common heading/legend specialization coverage remains open. |
| SURFACE-04 | B07, B10 | Investigation | Scope gate | [form-composition.md](../contracts/form-composition.md) | Separate responsive guarantees from private layout implementation. |
| SURFACE-05 | B11 | Investigation | Scope gate | [theme-composition-v1.md](../contracts/theme-composition-v1.md) | Dialog CSS does not establish a window manager requirement or implementation. |
| SURFACE-06 | B12, 001D | Documentation review | Release review | [form-container-presentation.md](../contracts/form-container-presentation.md) | Manual composition guide describes existing panel/surface specialization; independent surface examples still require coverage review. |
| GRID-01 | B08 | Scope review | Scope gate | [grid-composition.md](../contracts/grid-composition.md) | Separate installed list/detail body ports do not establish shared structural replacement. |
| GRID-02 | B03, B08 | Internal | Later issue | [grid-composition.md](../contracts/grid-composition.md) | Header duplication alone is private; any shared public specialization gap belongs to GRID-03. |
| GRID-03 | B03 | Scope review | Scope gate | [common-presentation-roles.md](../contracts/common-presentation-roles.md) | Grid text-face coverage remains open. |
| GRID-04 | B08 | Investigation | Scope gate | [list-query-presentation.md](../contracts/list-query-presentation.md) | Check display-only and query presentation boundaries without changing scalar semantics. |
| GRID-05 | B10 | Internal | Later issue | [grid-composition.md](../contracts/grid-composition.md) | Residual CSS requires effective-selector evidence before removal. |
| GRID-06 | B11 | Investigation | Scope gate | [ui-runtime-v1.md](../contracts/ui-runtime-v1.md) | Historical scope of resizing, column configuration, virtualization, drag/drop, spreadsheet and hierarchy must be reconciled individually. |
| GRID-07 | 001C, 001D | Documentation corrected | Release review | [grid-composition.md](../contracts/grid-composition.md) | Replace superseded session/validation statements with explicit host versus adapter boundary. |
| NAV-01 | B01 | Known defect | Scope gate | [menu-presentation.md](../contracts/menu-presentation.md) | Outside dismissal explicitly pending for other dropdowns; neutral account popover already supports it. |
| NAV-02 | B01 | Known defect | Scope gate | [menu-presentation.md](../contracts/menu-presentation.md) | Terminal dismissal explicitly pending; preserve modifiers, downloads and focus. |
| NAV-03 | B01, B11 | Investigation | Scope gate | [menus.md](../contracts/menus.md) | Kind and placement independent; presentation-exclusive expansion exists; further policy needs scope decision. |
| NAV-04 | B02, B03 | Scope review | Scope gate | [menu-presentation.md](../contracts/menu-presentation.md) | Exact overflow/legacy owner specialization remains open. |
| NAV-05 | B09 | Scope review | Scope gate | [presentation-family-specialization.md](../contracts/presentation-family-specialization.md) | Passive navigationFace is not shared structural replacement. |
| NAV-06 | B11, 001D | Scope review | Scope gate | [menus.md](../contracts/menus.md) | Typed mode wins over legacy; retirement is a separate compatibility decision. |
| NAV-07 | B11, B12 | Investigation | Scope gate | [form-tabs-presentation.md](../contracts/form-tabs-presentation.md) | Manual owner and vertical presentation acceptance not established by CTR-09. |
| NAV-08 | 001D | Documentation review | Release review | [menus.md](../contracts/menus.md) | Navigation specialization guide exists; reconcile actual Showcase evidence and dismissal limitations. |
| FEEDBACK-01 | B02 | Scope review | Scope gate | [feedback-messages-presentation.md](../contracts/feedback-messages-presentation.md) | Exact owner identity remains open. |
| FEEDBACK-02 | B03, B11 | Investigation | Scope gate | [feedback-messages-presentation.md](../contracts/feedback-messages-presentation.md) | Application source is documented; source-specific face specialization is not established. |
| FEEDBACK-03 | B09 | Scope review | Scope gate | [presentation-family-specialization.md](../contracts/presentation-family-specialization.md) | Distinct feedback ports do not establish a common structural region. |
| FEEDBACK-04 | B03 | Scope review | Scope gate | [common-presentation-roles.md](../contracts/common-presentation-roles.md) | Text-face coverage overlaps FIELD-01, SURFACE-03 and GRID-03; coordinate follow-up. |
| FEEDBACK-05 | B04 | Internal | Later issue | [feedback-summary-presentation.md](../contracts/feedback-summary-presentation.md) | Mounting refactor must preserve asynchronous reveal and focus. |
| FEEDBACK-06 | 001C, 001D | Documentation review | Release review | [application-validation.md](../contracts/application-validation.md) | Application source and validation boundary documented; feedback specialization guide needs completeness review. |

## Release gates and unresolved decisions

- G3-TYPED-FAMILIES (B05–B09), G3-INNER-REGIONS (B02–B03, B06–B09): scope review remains open; no blanket deferral. G3-MANUAL (B12): representative CTR-09 acceptance and manuals exist; G3-REGRESSION and G3-CONSUMER require exact release and independent consumer acceptance.
- Collection cardinality and uniqueness: [application validation](../contracts/application-validation.md) explicitly excludes built-in rules and provides the evaluator boundary. Confirm historical requirements and exercise invalid collection submission via that boundary; native declarative constraints remain unimplemented, not silently waived. Update the application-validation contract and field configuration guide if scope changes.
- NAV-01/02: prioritize a focused interaction review and explicit scope decision before publication. Preserve lateral multiple expansion, exclusive dropdown siblings, Escape, native links and logical focus. Update menu contract and navigation specialization guide with any correction.
- CTR-07/08 and [CTR-09](ctr-09-composition-acceptance.md) are scoped evidence, not exhaustive integrity acceptance. Exact candidate submission, invalid drafts, stale identities, application validation, authoritative outcomes and accessible behavior remain release gates.
- Showcase reports 55 unit and 184 browser passes plus publication audit for its manual-page block; this is consumer-reported evidence on the previous local package set, not evidence for the final npm distribution. Verify actual consumer pins and fresh installation separately.
- Reconcile existing remote issues before creating any new ones; record canonical issue IDs and explicit scope decisions. No issue creation, version changes, publication or functional changes authorized here.
- Existing guides: [quickstart](../form-quickstart.md), [field configuration](../field-configuration-guide.md), [manual composition](../manual-page-composition-guide.md). Keep missing examples and limitations visible until reviewed.

## Status

All 39 historical findings have a preliminary individual disposition. Scope-gate decisions, remote issue reconciliation, full manual review and exact release acceptance remain open. No new tests were run for this documentation change.
