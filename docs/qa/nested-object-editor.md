# Nested object editor audit — AUR-NESTED-OBJECT-001

The audit found no missing runtime capability for explicitly catalogued nested
scalar leaves and independently identified collections. This change adds focused
tests, an installed-package QA scenario and contract documentation; it introduces
no public API or alternate document, validation or presentation-state owner.

| Capability | Existing mechanism | Focused evidence |
| --- | --- | --- |
| Root objects, multiple object levels and scalar properties | Recursive `DocumentObject`, complete typed `ValuePath`, ordinary FORM fields | `tests/nested-object.test.mjs`; `nested-editor.spec.mjs` |
| Independent collections in object branches | Explicit collection IDs and full collection paths | Same tests: alpha/beta collections |
| Collections nested inside keyed row objects | Collection catalogue includes parent property/row segments | Same tests: alpha row a/profile/children row n |
| Scalar leaves inside keyed row objects | Ordinary FORM catalogue leaf, not an object-valued GRID column | Same tests: profile/deep/note |
| Multiple independent structures and ordered presentation | One session, explicit tabs/sections/groups | Same tests and `/default-theme/?scenario=nested-editor` |
| Validation, lossless inputs and local/server feedback | Recursive validation plan, original binder and summary | Unit tests and installed-APF browser tests |
| Dirty/discard/save, permissions and saving locks | Existing `DocumentSession` and inherited ancestry restrictions | Unit tests and installed-APF browser tests |
| Stable identity, reveal and themes | Keyed paths, exact FORM reveal, existing retained DOM | Desktop/mobile Chromium through all five themes |

The audit inspected DocumentObject/DocumentCollection, immutable session traversal,
binding/projection, composeForm, FormComposition, DetailGrid, recursive validation
and FeedbackSummary. Existing state/validation/form/editor tests already exercised
parts of nested traversal. The missing evidence was a combined scenario covering
deep row-object leaves, multiple independent branches, nested collection scopes,
presentation ordering, stale catalogue rejection and the complete session lifecycle.

The new unit tests preserve absent/null/empty/boolean/string/raw inputs at exact
typed paths, check invalid and incomplete drafts, diagnostics for unknown/excluded
and duplicate placements, stable keys through reorder, removed-row stale paths,
inherited restrictions and keyed server rejection. The private QA fixture consumes
the built public APF package. Browser tests exercise actual controls and event
channels, summary navigation, accessible help, lossless actions, focus/DOM retention,
removal, locks, discard and save. Existing editor suites remain required, including
OPTIONAL and HELP/TOUCHED. No validation result is changed by composition or reveal.

## Intentional limits

- GRID columns address immediate properties. Literal dotted property names work;
  dots do not traverse objects. Unknown dotted names and object-valued columns fail.
  Deeper row fields use an explicit FORM leaf; nested collections use separate
  catalogue entries. No GRID redesign is needed for these supported scenarios.
- Applications supply field/collection catalogues, permissions and placements.
  Objects are not inferred as controls or fabricated rows. There is no generic
  recursive generator or arbitrary object-shape editor.
- Applications must remove stale catalogue entries after parent-row removal and
  retire touched prefixes before key reuse. Stable keys, not row positions, define
  identity. A missing included path fails rather than silently retargeting.
- Existing structural depth, native textarea newline and renderer limitations
  remain. Chromium desktop/mobile evidence does not certify other browsers or
  assistive technologies.

Validation follows the [verification policy](verification-policy.md): focused
tests and applicable final `./bin/check` in ephemeral Docker, plus
`git diff --check`. The standard check also verifies production APF packages and
disposable consumers; the testbed stays outside distributed packages.
