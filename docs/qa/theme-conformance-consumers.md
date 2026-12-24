# External consumer audit (AUR-THEME-CONFORMANCE-001G1)

Historical scope and intermediate findings are retained below. See the
[final H acceptance](theme-conformance-acceptance.md) for the evaluated
20-port catalogue, consumer status, verification results and remaining limits.

## Scope and reproducible source identities

This static audit follows the accepted A–F conformance work. It compares the
reviewed F candidate with published consumer sources; it does not execute or
modify those consumers, refresh package provenance, or approve a visual design.
Production AUR source is unchanged by A–F from the following baseline.

| Repository | Inspected revision | Role |
| --- | --- | --- |
| [angular-ui-runtime](https://github.com/alxarafe/angular-ui-runtime/tree/c130377ca0c38d92a845c35ddd50dd4b6f0007c1) | `c130377ca0c38d92a845c35ddd50dd4b6f0007c1` plus reviewed A–F QA changes | Public presentation contracts and testbed |
| [arp-php-test](https://github.com/alxarafe/arp-php-test/tree/22671e6fbb40db0078fb3181131e19d7937252b2) | `22671e6fbb40db0078fb3181131e19d7937252b2` | PHP application, dictionary and module lifecycle integration |
| [arp-contract](https://github.com/alxarafe/arp-contract/tree/4ae449ce57322a7c6e7e3844c3bd151e1f5478e8/demo/client/angular) | `4ae449ce57322a7c6e7e3844c3bd151e1f5478e8` | Shared Angular client, including real PHP CRUD |
| [arp-angular](https://github.com/alxarafe/arp-angular/tree/e3ead400afe066ebd1300c2d7148513f408e3abb) | `e3ead400afe066ebd1300c2d7148513f408e3abb` | Repository contains only README and LICENSE at this revision |
| [aur-showcase](https://github.com/alxarafe/aur-showcase/tree/436a78ab21c9930fc713c76220ff855afad426f2) | `436a78ab21c9930fc713c76220ff855afad426f2` | Independent APF consumer with an existing external theme |

The published `arp-php-test` tree has PHP entrypoints, Composer dependencies,
module code, SQL, Docker configuration and PHP tests. There is no Angular
workspace, stylesheet, AUR theme definition or frontend package in that tree.
The real ARP frontend is the shared client in `arp-contract/demo/client/angular`;
its real CRUD integration uses the separate `arp-php` demo host, not
`arp-php-test`. The existing independent theme is `Showcase Custom` in
`aur-showcase`. No unpublished local frontend or theme has been inspected.
Do not introduce a second frontend into the PHP integration fixture just to
satisfy this milestone. Use the existing external theme for visual migration
and the shared ARP client for real transport/document integration. A separate
consumer change is allowed when justified and authorized, not as a side effect
of AUR library validation.

## Existing consumer integration

### Shared ARP client

Source paths in this section are relative to `demo/client/angular/`.

- `src/main.ts` uses `provideAur()` and registers Alternative, Cyberpunk,
  Vintage and High Contrast alongside packaged Default. There is no consumer
  `ThemeDefinition` with its own presentation implementations.
- `src/app.ts` and `src/app.html` use `ThemeService`, `ThemeRegistry` and
  `ThemeShellOutlet`. `src/styles.css` loads the five packaged theme stylesheets
  and contains application-owned layout. Its presence does not demonstrate
  independent replacement of AUR presentation components.
- `src/remote/crud-aur.ts` constructs `FormDefinition`, `FormLayout`, exact
  `DocumentSession` and `ListGridContext` from admitted metadata. The current
  profile is INTEGER/STRING/TEXT, not an exhaustive field catalogue.
- `src/remote/crud.ts` uses `bindDocumentEditor`, the public intent/session
  operations and application-owned `FormViewState`. `src/remote/crud.html`
  mounts `aur-list-grid` and `aur-form`. It currently owns pagination buttons,
  record consultation markup, authentication, operation controls and status
  display. Authorization, transport, confirmation, write admission, uncertain
  write handling and readback remain application responsibilities. Assess
  existing public pagination, form actions, read-only forms and feedback
  before replacing duplicated generic presentation; do not move business
  policy into a theme or silently change the current protocol.
- `tests/browser/crud-baseline.spec.mjs` exercises exact drafts, null/empty,
  local validation, read-only, save/recovery and theme/language transitions.
  It also uses table-specific selectors (`aur-list-grid tbody tr`, `th`) and
  a positional `aur-document-input button` selector. These must not become
  prerequisites for a different list body or presence implementation. Migrate
  common tests to public behavior and retain dedicated markup assertions for
  their owning presentation. Preserve every functional assertion.
- `bin/run`, `scripts/prepare.sh` and `scripts/install-packages.mjs` implement
  a clean source revision guard, read-only mounts, ephemeral build and seven
  installed APF archives; they record the source and archive hashes and reject
  dependency/lockfile drift. `bin/integration-crud` adds the real PHP/MariaDB
  host and its existing regression requirements.

### Showcase Custom

Source paths in this section are relative to `aur-showcase/`.

`src/themes/showcase-custom.ts` registers a consumer-owned panel and form frame.
`src/themes/presentations.ts` adds the contextual shell and `showcase-active`
segmented renderer. Thus the Custom registration overrides two of the fourteen
artifacts (`shell`, `panel`), one component (`form`) and one optional control;
there are no own editor or icon registrations. Missing entries intentionally
fall back. It is an authentic external extension but not an independent full
catalogue. `src/themes/diverse-shells.ts` uses public projection regions for
navigation. Do not rely on the older `docs/presentation-diversity.md` description
of DefaultNavigation wrappers as the current implementation.

| Existing customization | Evidence | Current AUR migration path |
| --- | --- | --- |
| Contextual Custom shell and Cyberpunk command bar | `src/themes/diverse-shells.ts` | Preserve public shell regions; implement visual typed menu/overflow through existing ports |
| Horizontal menu and button/link decoration | `src/themes/diversity.css`, SC-06 / MENU-001 | Own menu presentation markup and styles, not `aur-menu-view` descendant selectors |
| Tab/group/frame visual customization | `src/themes/showcase-custom.css`, SC-06 / FORM-001; `src/themes/diversity.css` | `formTabs`, `formGroup`, `formSection`, `formBody`, `formActions` and projecting frame |
| Invalid control decoration | `src/themes/showcase-custom.css`, SC-06 `[aria-invalid='true']` | Use owned editor/presence markup and accessible invalid state; remove workaround only after equivalent evidence |
| Checkbox/switch/segmented active field | `src/themes/active-renderers.ts`, `active-domain.ts` | Preserve optional domain, exact fallback and public events; no second state owner |
| Localized lossless editor and presence limitations | `docs/issues/AUR-API-001-editor-presentation.md` | Re-evaluate existing editor/presence ports; keep exact raw/null/absent behavior and all admitted operations |
| List/detail/feedback visual fallback | `src/themes/presentations.ts` has no corresponding Custom entries | Adopt the six grid and two feedback ports where used; verify actual mounting |

Existing tokens and consumer-owned styles are legitimate. The recorded SC-06
exceptions are specific workarounds, not public CSS contracts. Do not remove
usability safeguards simply to produce a selector-free diff. A consumer theme
can use public controls and outlets without implementing application policy.

### Provenance blocker

Both consumers currently pin AUR to
`61c02f85b083c1bd4f13641a48d147957ef71639`: see the shared client's `bin/run`
and `README.md`, and Showcase's `package-inventory.json`. Direct inspection of
`ThemeComponents` at that AUR revision confirms only `form`, `listGrid` and
`detailGrid`. The current baseline exposes nineteen component keys. This is a
source-level incompatibility with adopting the sixteen newer ports on the
existing consumer pins, not evidence that the new AUR implementation fails.
A clean candidate APF distribution and explicitly authorized pin/provenance
refresh are prerequisites to executing migration tests. Identical package
version strings do not prove identical archive content. Retain the existing
version, dependency and lockfile rules and record the actual candidate revision
and package hashes; no pin is changed in this audit.

## Findings and G2 decision

The existing consumer workarounds for menu orientation, form interiors, editing
and grid/feedback structure now have relevant public ports in the inspected AUR
baseline. No new menu, grid, editor or action engine is justified by these
workarounds. Migration and behavioral tests are still required before declaring
an individual issue resolved in a consumer.

Two residual fixed visual leaf categories remain confirmed by production source:

1. `projects/ui-runtime/src/form/form-outlets.ts` renders the literal field help
   in a fixed paragraph with the host-owned `context.id + '-help'` reference.
   The existing feedback-messages scope does not include field help.
2. `projects/ui-runtime/src/form/form-composition.ts` renders four translated
   empty-state paragraphs (`aur.form.empty`, `emptyTab`, `emptySection`,
   `emptyGroup`) directly. Replacing the enclosing frame or container does not
   replace those leaves.

They prevent a claim that the external presentation controls every form visual
leaf. They are not proved blockers of the existing ARP CRUD profile or evidence
of broken functionality. If G is to close this documented structural gap,
G2 should introduce only a narrow passive presentation boundary for field help
and empty form content, or a compatible extension with equivalent semantics.
Keep help distinct from validation/error/live announcements. The runtime must
retain conditions, message translation, stable description anchors, native form
semantics and retained views. Preserve existing neutral fallback and avoid a
new general-purpose text or action engine. A production extension needs a
separate scoped diff and regression tests; update the A/E/F catalogue and
resolution matrix if a new component key is introduced. This audit does not
authorize a particular public API design.

The mandatory Default registration, semantic form/tabpanel wrappers, hidden
state, feedback IDs/live regions and safety/legibility CSS are not inherently
Default visual dependencies. The icon catalogue is public; themes may render
`AurIcon` in their owned components. The absence of icon integration in every
existing operation template does not justify action metadata or mandatory
artwork in this unit. Review actual constrained-viewport behavior rather than
removing runtime ownership merely to claim total markup substitution.

## Proposed G3/G4 verification order

1. Complete or explicitly defer the bounded G2 leaves with documented rationale.
   Do not relabel an unresolved structural leaf as fully theme-owned.
2. After separate approval of APF provenance, migrate Showcase Custom through
   its existing Docker package-import workflow. Preserve its identity, all six
   theme IDs, public navigation regions, independent application sessions and
   i18n. Replace the identified temporary descendant-selector workarounds with
   validated presentation implementations. Do not copy QA-only diagnostics or
   fixtures into the application.
3. Register a genuine external theme in the shared ARP client (or adopt shared
   reusable presentation code only under an explicitly designed public boundary).
   Keep the existing five themes and real CRUD protocol; use public AUR ports
   and theme-owned CSS for the surfaces exercised by ARP. No PHP backend or
   contract schema change is justified by the static audit alone. Modify backend
   code only for a separately demonstrated functional or architectural need.
4. Run each affected consumer's focused Docker checks, then its authorized
   acceptance and actual PHP/MariaDB CRUD integration. Preserve all exact values,
   authorization/visibility, null/empty/absent/raw state, rejected/uncertain
   writes, readback, focus, document identity and existing dataset assertions.
5. Capture desktop/mobile views and review keyboard navigation, descriptions,
   invalid and disabled/read-only states, visible focus, contrast, forced colors,
   reflow, independent language/locale and meaningful/decorative icon behavior.
   Confirm no accidental Default visual resolution on the intended external
   routes and identify all intentional fallback and residual runtime markup.
   Browser success or screenshots alone do not certify WCAG or visual approval.

Keep AUR, Showcase and ARP changes in their respective repositories, with
separate diffs, commits and evidence. Do not change versions, lockfiles, pins,
remote branches or deployments in G1. The audit is documentary only; no Docker
build, browser test, backend execution, or full AUR acceptance was performed.

### G2 candidate update

The residual text leaves identified above are addressed by the optional
`formText` port in [the dedicated contract](../public/en/forms/contracts/form-text-presentation.md).
The G1 inspection describes its historical baseline; the new port requires
focused acceptance and consumer adoption before claiming visual independence.
