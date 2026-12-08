# External theme conformance audit (AUR-THEME-CONFORMANCE-001A)

Reviewed baseline: `c130377ca0c38d92a845c35ddd50dd4b6f0007c1` (merge of
AUR-THEME-FEEDBACK-001, PR #73). This is a static inventory and scope proposal,
not an executed conformance matrix or approval of a visual design.

Historical scope and intermediate findings are retained below. See the
[final H acceptance](theme-conformance-acceptance.md) for the evaluated
20-port catalogue, consumer status, verification results and remaining limits.

## Implementation status and evidence

The architecture roadmap is not a reliable implementation checklist on its own.
Presence, menu, form, grid and feedback work was merged in PRs #69–73 respectively.
The specialized contracts and actual source supersede historical pending-unit
statements about those implementations. Merge status does not by itself establish
all behavioral or visual acceptance claims. Preserve the existing evidence and
inspect the corresponding execution receipts when needed.

The public theme definition and resolver establish four independent catalogs:
14 artifacts (three structures and eleven field artifacts), 13 editor keys,
19 component keys and 53 official icon names. There are also application-defined
optional controls and 48 optional semantic CSS tokens. Do not equate an entry in
one catalog with coverage of another catalog or with a mounted presentation.

## Catalog and existing fixture inventory

| Boundary | Public keys or scope | Existing installed-APF browser evidence to inspect | Remaining combined proof |
| --- | --- | --- | --- |
| Structures | `shell`, `navigation`, `panel` | `composition`, `navigation`, `theme-base`, `default-theme`, `menus` | All three owned by an external theme, including both navigation modes |
| Scalar artifacts | Eleven `field.*` entries in `ThemeArtifact` | `default-theme`, `theme-base`, `editor-hosts`, `optional-themes`, `regional` | All eleven external implementations mounted without Default artifact reuse |
| Controlled editors | Eleven `field.*` keys, `choice-selector`, `optional-control` | `editor-hosts`, `editor-ports`, `editor-lifecycle`, `editor-extraction`, `editor-optional`, `selector` | Exercise each key and its applicable surface/host routes with external artifacts |
| Frame components | `form`, `listGrid`, `detailGrid` | `theme-base`, `form-external-presentations`, `grid` | Three external frames coexisting with their independent interior ports |
| Presence | `presence` | `editor-hosts` | Combine with external scalar and lossless value presentations |
| Menus | `menu`, `menuOverflow` | `menu-presentations`, `menus` | Combine with an external shell and other live ports |
| Form interiors | `formActions`, `formGroup`, `formSection`, `formTabs`, `formBody` | `form-external-presentations`, `form-integration`, `form-slots` | Retained fields, collections and slots under the complete external theme |
| List grid | `listQuery`, `listPagination`, `listGridBody` | `list-query-presentation`, `list-pagination-presentation`, `list-grid-body-presentation`, `grid-integration` | Combined with independent scalar query artifacts and other ports |
| Detail grid | `detailRowActions`, `detailCollectionActions`, `detailGridBody` | `detail-actions-presentation`, `detail-grid-body-presentation`, `detail-grid-reveal`, `grid-integration` | Keyed retained editing with all external components active |
| Feedback | `feedbackMessages`, `feedbackSummary` | `feedback-messages`, `detail-feedback-messages`, `feedback-summary-presentation`, `operational-feedback`, `feedback-integration` | Combine with all other ports and retain actual reveal targets |
| Icons | `OFFICIAL_ICON_NAMES` and qualified external names | `icons` | External catalog resolution and actual rendering under the complete theme |
| Optional controls | Application-declared domains and compatible renderers | `rating`, `editor-optional`, `editor-extraction` | Compatible active control, alternative negotiation and exact fallback |
| CSS tokens | 48 optional inherited semantic values | `tokens` | External style isolation and intentional local inheritance, not mandatory use of neutral artwork |

The fixture names above identify existing specs, not assertions that every possible
variant is tested. For example, `editor-hosts.ts` registers all editor keys with
`HostPresentation`, but its host Default variant spreads `DEFAULT_THEME.overrides`.
`form-external-presentations.ts` combines the five form interior ports and a frame.
`grid-integration.ts` combines six grid ports and the two feedback ports, not all
19 component keys. These are useful independent and combined partial probes.

## Resolution and genuine replacement

`ThemeResolver` resolves each key independently. The packaged `DEFAULT_THEME`
registers the 14 artifacts, 13 editors, official icon catalog and 16 component
entries. The three frame keys (`form`, `listGrid`, `detailGrid`) can resolve to
`DefaultFormPresentation` through the neutral fallback. Other component entries
also have neutral runtime fallbacks; Default reexports their reference
implementations. Editor fallback has an additional legacy neutral path.

The complete-theme fixture must supply its own implementation for every key in
scope, including the three frames. Do not implement the fixture by spreading
Default catalogs, extending Default classes, projecting Default-owned visual
components or targeting their private selectors. Installing Default as the
required technical fallback is not the same as consuming its visual components.
Check resolution identity for every key and actual mounting on exercised routes;
absence of a Default CSS class alone is insufficient proof. Independently authored
components may implement multiple compatible keys. Reusing the public functional
hosts, placement directives and outlets is expected.

The editor renderer attachment is selected by the functional host. Consequently,
a fully external editor catalog is insufficient if an attached scalar artifact or
optional control still comes from Default. `fieldEditMode` also intentionally
routes `presentationOnly` to scalar artifacts; `grid.ts` uses that mode for list
query fields. Do not migrate those fields into document-editing semantics merely
to increase editor-key coverage. Preserve optional-control admission and native
fallback for unsupported exact domains. A deliberately tested fallback is distinct
from an accidental fallback in a claimed complete-theme route.

## Residual boundaries requiring explicit scope decisions

- `form-outlets.ts` renders the field help paragraph and owns its accessible ID.
  The feedback-messages port does not replace help. Classify this visual leaf
  separately from validation messages and retained accessible anchors.
- `form-composition.ts` renders translated empty form, tab, section and group
  paragraphs. These are not controlled actions or feedback summary entries. They
  are residual fixed visual leaves inside retained composition.
- Native form submission protection, field/feedback IDs, live-region wrappers,
  visibility, retained views, admission, state and typed-path reveal remain
  runtime responsibilities. Do not move these into theme code for the sake of
  declaring total replacement. Review host layout constraints for necessary
  safety/legibility versus unwanted visual coupling.
- The icon contract explicitly does not integrate icon consumers into existing
  functional templates. Test the complete catalog and public consumer, but do
  not introduce icon metadata or approve new artwork under a conformance claim.
- Shared cross-host action presentation is an open architecture decision, not a
  missing registration of the existing form/grid/menu ports. No new unified action
  engine is justified by this audit alone.

The two fixed-text leaf categories above prevent an unqualified claim that every
visual leaf is replaceable today. Decide whether to extend an existing passive
presentation contract or introduce a narrowly scoped compatible boundary before
claiming full structural coverage. This audit authorizes no production API change.

## Proposed acceptance sequence

1. B: author and exercise all fourteen external artifact implementations.
2. C: complete EDITOR-001D within this milestone; cover applicable scalar,
   lossless, native assistant, choice/paging and optional-control routes, including
   exact values, role focus, reconciliation, permissions and retired callbacks.
3. D: compose nineteen component overrides with the existing public hosts and
   retained placements; resolve the residual leaf scope before complete-theme
   acceptance. Any production extension requires a separately agreed unit.
4. E: mount the complete consumer-authored theme from installed public APF exports;
   cover artifacts, editor keys, component keys, icon catalog and compatible
   optional controls without unintended Default visual resolution.
5. F: exercise partial overrides, intentional Default and neutral fallbacks,
   switching in both directions, localization and independent locale, stable
   state, controlled events, exact values, focus/caret and lifetime guards.
6. G: inspect visual independence and accessibility obligations with desktop/mobile
   Chromium, keyboard, accessible names/descriptions, reflow and forced colors.
   No certification or official theme redesign follows automatically.
7. H: review accumulated diff and execute the explicitly authorized complete
   Docker verification on the final source; retain the manifest, package receipts,
   browser results, skips and visual-reference comparisons under the existing policy.

No dependency, package version, reference image, consumer repo or production code
changes belong to A. This document does not require a separate package build or
browser run. The matrix remains a proposal until each subsequent unit is approved.
