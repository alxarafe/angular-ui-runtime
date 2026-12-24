# Semantic iconography (AUR-THEME-ICONS-001)

This contract implements the icon boundary in the
[presentation architecture](../theme-presentation.md). It adds
graphics, not actions, permissions, document operations or replacement editor/menu/
form/grid/feedback compositions. Existing functional labels and templates remain
unchanged. An icon identity does not imply that AUR implements its operation.

## Official catalog and identifiers

`OFFICIAL_ICON_NAMES` is the authoritative frozen tuple exported by the runtime
and reexported by the facade. `OfficialIconName` is derived from that tuple;
Default completeness, validation and coverage tests consume the same source.

| Group                   | Official names                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| Operations (12)         | add, remove, edit, save, cancel, copy, undo, redo, refresh, close, move-up, move-down       |
| Navigation (10)         | home, menu, back, forward, first, previous, next, last, expand, collapse                    |
| Queries/selection (8)   | apply-query, search, filter, sort, sort-ascending, sort-descending, select, clear-selection |
| States/feedback (10)    | success, error, warning, info, pending, loading, disabled, read-only, draft, unknown        |
| Presence/editing (6)    | unset, null, empty, value, clear, reveal                                                    |
| Documents/resources (7) | file, folder, upload, download, print, export, attachment                                   |

There are no aliases. `delete` is not accepted. Remove is not silently translated
to a backend delete operation; cancel/close, previous/back, pending/loading and
sorting/row reordering remain distinct. Clear is not absent, null or empty. No
success icon is inferred from absence of errors. Owners choose semantic identities
explicitly; names are never inferred from action IDs, labels, URLs or document data.

An external identifier contains at least two dot-separated segments. Each segment
matches `[a-z][a-z0-9]*(?:-[a-z0-9]+)*`. Matching is exact, with no case folding,
whitespace trimming, translation or normalization. The first segment `aur` is
reserved, and `constructor`, `prototype` and `__proto__` are forbidden segments.
Examples: `com.acme.orders.approve`, `acme.approve`. `acme..approve`, `Acme.approve`,
`aur.save`, and unqualified `approve` reject.
The dotted-name template literal type is useful typing, not runtime validation.
`isIconName(unknown)` implements the grammar and official-name membership checks.

## Public representation contract

Import from `@alxarafe/aur`, or from `@alxarafe/ui-runtime` in an advanced consumer:

```ts
interface IconRenderContext {
    readonly name: IconName;
}
interface IconPresentation {
    readonly context: InputSignal<IconRenderContext>;
    readonly unavailable: OutputEmitterRef<void>;
}
type IconCollection = Readonly<Partial<Record<IconName, Type<IconPresentation>>>>;
interface IconResolution {
    readonly name: IconName;
    readonly component: Type<IconPresentation>;
    readonly theme: string;
}
```

A renderer is a compiled standalone Angular component with public input `context`
and output `unavailable`. One component may render several names. The context is
only graphical identity: no session, exact values, permissions, validation or
functional actions. Do not mount interactive controls or focus targets in a
renderer. It must not emit functional events, move focus or instantiate the same
semantic host recursively. The runtime does not sandbox trusted application code.

For example, an application-owned renderer can use a compiled template:

```ts
@Component({
    selector: 'app-save-icon',
    template:
        '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false"><path d="M4 3h13l4 4v14H3V3h1M7 3v6h10V3M7 21v-8h10v8" fill="none" stroke="currentColor" /></svg>',
})
class MySaveIcon implements IconPresentation {
    readonly context = input.required<IconRenderContext>();
    readonly unavailable = output<void>();
}
```

Import Component/input/output from Angular and the icon types through the public
AUR entry point. The [installed-APF QA renderers (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/apps/testbed/src/icons.ts)
provide concrete SVG, raster, font, CSS and component examples. Their resources
and deliberately failing cases are fixtures, not a production asset loader.

`ThemeDefinition.icons` is optional. `RegisteredThemeDefinition.icons` is always
a separate frozen, null-prototype own-entry map. Omitted/undefined maps normalize
to empty maps. Only an own `icons` field/option declares configuration; inherited
fields do not silently enable or override it. Ordinary and null-prototype input records are supported; arrays,
Map/Set/Date, non-record prototypes, symbols, accessors, non-enumerable entries,
invalid names and invalid components reject with `IconConfigurationError`.
Component types and Angular metadata are never frozen.

Reflection validates standalone metadata and binding names. It cannot prove the
TypeScript payload, safe code, a correct drawing, accessibility or complete glyph
support inside an arbitrary external renderer. Those are author obligations and
acceptance evidence, not promises of metadata validation.

`snapshotIconCollection` validates/copies a collection. `composeIconCollection(base,
overrides?)` validates both inputs before explicitly applying right-hand overrides,
returning a fresh immutable map. It requires a base. It intentionally permits
replacement; it is not an accidental last-writer registration mechanism. Duplicate
properties already overwritten while JavaScript constructs an object cannot be
detected after the fact. No named collection registry, arbitrary resolver callback
or asynchronous package loader is introduced.

## Default and legacy compatibility

The distributed `DEFAULT_THEME` owns `DEFAULT_ICONS`, covering all 53 official
identities. `provideAur()` supplies it without additional icon configuration.
Themes may omit icons entirely or provide any subset, including an empty map.

A custom legacy Default that omits/sets undefined `icons` remains valid for all
existing capabilities. `ThemeRegistry.hasDefaultIcons` records this original
capability distinction before maps normalize. Any `resolveIcon` request then throws
`IconCapabilityUnavailableError`, even if an additional theme supplies every icon.
Private omission provenance follows an unchanged normalized map when a registered
definition is reused or spread. Replacing it with a different explicit map is a
new declaration and is validated normally; no public metadata flag is required.
An explicit Default icon map must cover all official names; incomplete or empty
Default maps reject at registration. Extra qualified names are allowed.

The advanced route remains `provideThemeRuntime([DEFAULT_THEME, ...themes])`.
A custom complete legacy Default can adopt iconography by composing its definition
with `DEFAULT_ICONS`, imported publicly from `@alxarafe/ui-theme-default`.
The runtime never imports or depends on Default. The fourteen base artifacts and
existing provider/optional-control contracts are unchanged. Existing components
do not instantiate AurIcon unconditionally, so legacy applications are unaffected.

## Resolution and independent fallback

`ThemeResolver.resolveIcon(name)`:

1. Validates the name; invalid syntax/unsupported bare names throw `InvalidIconNameError`.
2. Requires the complete Default icon capability.
3. Looks for an own entry in the active theme.
4. Otherwise looks for an own entry in Default for that same name.
5. Throws `UnknownIconError` if neither has it.

It returns a frozen `IconResolution`. It never searches unrelated registered
themes or substitutes unknown/info/a question mark. Every omission is resolved
independently, without warnings. Registration/resolution does not load graphics.

## Consumer component

```html
<button type="button" (click)="save()">
    <aur-icon name="save" />
    {{ saveLabel() }}
</button>
<aur-icon name="warning" mode="meaningful" [label]="warningDescriptor" />
```

`AurIcon` is standalone (`aur-icon`) with required `name: IconName`,
`mode: 'decorative' | 'meaningful'` (default decorative) and optional
`label: string | AurMessageDescriptor`. Meaningful mode requires a nonempty
resolved label; invalid modes and missing/blank meaningful labels reject explicitly.
Descriptors use existing `AurI18n` fallback/translation and update reactively.
No functional label is derived from the icon name. In decorative mode the owner
retains its own visible/accessible label; the icon is hidden from accessibility.

Meaningful hosts expose `role=img` and their label. The graphical subtree is
aria-hidden and inert; conforming renderers contain no interactive descendants.
The host has no tabindex, click action or keyboard behavior. Buttons/links remain
the functional targets and own their dimensions and accessible names.

The host stays mounted. A changed resolved component replaces only the graphic;
the same type receives updated immutable context without unnecessary recreation.
Theme changes use the nearest configured registry/service through Angular DI;
icons also work outside shells. CSS class selection is not collection selection.
No theme class is automatically added to the inline host.

## Graphic failure and diagnostics

Malformed configuration, unknown requests and programming errors are not graphic
load failures. They are not broadly caught or hidden with a fallback. A valid
renderer signals a resource failure through `unavailable.emit()`.

AurIcon attempts the Default entry for the same name only when the failed entry
came from another theme and Default supplies a different component type not already
attempted. It never searches unrelated themes or retries a failed candidate.
If Default also fails, or no different Default candidate exists, the graphic is
removed. A meaningful icon retains visible fallback text; a decorative icon remains
aria-hidden and can be empty. Functional owner labels stay intact.

Public `status` is a readonly signal: `ready` (selected renderer, not proof of asset
load), `fallback`, or `unavailable`. `data-icon-status` reflects it for inspection.
The public `degraded` output emits a frozen `IconDegradation` for each accepted
failure:

```ts
interface IconDegradation {
    readonly name: IconName;
    readonly failedTheme: string;
    readonly fallback: 'default' | 'none';
}
```

The diagnostic is emitted after the fallback/empty state is selected. It never
changes documents, authorization, actions or validation. Duplicate/late events
from a retired mount or obsolete queued request are ignored. Failures are local
to the host, never globally cached. There are no automatic infinite retries.

Failure state resets when the requested name or primary resolved component type
changes. Changing only language, label, CSS, or the theme ID while keeping the same
name and primary type does not retry failed resources. A same-type context update
does not recreate that component. Because `unavailable` carries no request payload,
external renderers must cancel obsolete asynchronous work when their context changes;
an emission after a context update cannot identify which old operation produced it.

There is no universal detection of font, CSS or external-renderer failures. Authors
report detectable failures and retain semantic alternatives. This graceful graphic
degradation does not certify package installation or excuse missing assets declared
essential under the theme package contract. There is no new theme lifecycle loader.

## Individual, partial and complete customization

```ts
provideAur({
    icons: {
        save: MySaveIcon,
        'com.acme.orders.approve': ApproveOrderIcon,
    },
});
const corporate: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-corporate',
    icons: { save: MySaveIcon },
};
```

The facade validates its icon override map before composition with the original
Default collection; shared DEFAULT_THEME/DEFAULT_ICONS are never modified. The
same registry then snapshots that local Default. Parent/child and sibling injectors
remain independent. Do not pass another `default` theme or configure provideAur
twice in one EnvironmentInjector. Existing optional controls remain unchanged.

A complete collection is just a public immutable map assigned to `icons`; a partial
one changes only its own names. Use `composeIconCollection` for deliberate layering.
External actions/components consume AurIcon directly. Current MenuItem,
ContextAction and grid definitions do not acquire icon metadata in this task.

## Technologies, CSS, security and author obligations

The same component contract can render compiled SVG, PNG/WebP, a chosen font,
CSS shapes or ordinary Angular content. There is no adapter per technology in
production and no compulsory Material/Font Awesome/Lucide dependency.
The installed-APF QA fixture covers original raster/font assets, component-local
CSS and SVG, including an application subpath. Font and image data are committed
testbed-only resources with original Apache-2.0 provenance; their one-off generation
tools are not repository/runtime dependencies or build requirements.

Default uses original, compiled SVG templates and static original path data,
currentColor and relative sizing. No scripts, foreignObject, external references,
markup injection, unsafe trust bypass or network download is required. Its drawings
are a functional reference, not approval of the final Default theme identity.
No new collections/redesigns are supplied for other official themes.

Third-party application components are trusted code. Do not interpret external
configuration as code, arbitrary SVG/HTML, imports or URLs. Image/font references
must be approved constants or explicit application asset mappings, not strings
constructed from semantic names. Use declared assets and known bases; do not assume
node_modules is served over HTTP. Do not introduce executable/data/blob resource
escapes, external SVG references or automatic library downloads. Audit any chosen
third-party resources for license/attribution/redistribution requirements.

No icon tokens are added: the 48 existing tokens remain unchanged. AurIcon inherits
currentColor and typography; consumers can style its public host. Relative sizing,
intrinsic aspect and component-local geometry avoid a technology-wide viewBox or
stroke requirement. `--aur-border-width` is not SVG stroke width. Owner layouts
may use appropriate existing spacing tokens for icon/text separation. Do not apply
disabled opacity twice or infer a functional disabled state from an icon.

```css
.toolbar aur-icon {
    font-size: 1.25rem;
}
.toolbar button {
    display: inline-flex;
    gap: var(--aur-space-1, 0.25rem);
}
```

Separate CSS scopes do not create independent ThemeServices; use independent
injectors when different collections must be active simultaneously. Forced colors
and intrinsic raster/font limitations need technology-specific checks. Labels,
state text, focus and target size cannot depend solely on the drawing or color.
Automated checks are not complete WCAG certification.

## Packaging, evidence and remaining integration

Seven private APF packages, existing versions/dependencies, mandatory Default,
facade identity reexports and transitive installation are retained. The runtime
exports contracts/host; Default alone owns the reference collection; the facade
reexports it rather than embedding a copy. Existing public CSS exports stay intact.
There is no eighth package, remote registry or automatic resource loader.

Referencing a complete Default map can retain its renderers in a consumer bundle;
individual-icon tree shaking is not promised. Package and installed-consumer
raw/gzip/Brotli measurements are QA evidence, not universal size guarantees.

Unit/type probes cover names, unsafe collections, immutable snapshots, completeness,
legacy capability and independent resolution. Facade tests cover direct overrides,
isolation and validation. Installed-APF browser scenarios cover the 53 drawings,
partial/full collections, technologies/subpaths, focus/caret/document stability,
accessibility/CSS, failure diagnostics and independent injectors. Evidence lives
under `artifacts/icons/`, outside every distributed package. The existing five-theme
suite remains required; no visual reference is changed to conceal a regression.
The [acceptance mapping (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/semantic-icons.md) identifies concrete A-Q probes,
measurement/reproducibility artifacts and the scope of the browser evidence.

Editor/presence/menu/form/grid/feedback presentation ports, action icon metadata,
visual identity redesigns and full external-theme/WCAG acceptance remain separate
future work. The presence of an icon does not complete those integrations.
