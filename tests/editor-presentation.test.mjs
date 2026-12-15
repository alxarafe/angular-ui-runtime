import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext } from '@angular/core';
import {
    EDITOR_KEYS,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
    providePresentationFamilies,
    AurEditorValuePresentation,
    createEditorBindingIdentity,
    createEditorSurfaceIdentity,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { snapshotEditorContext } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation.js';
import { injectPresentationFamilyOverrides } from '../out-tsc/tests/projects/ui-runtime/src/theme/presentation-family.js';
import { EditorPresentationGate } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation-gate.js';
import { editorRendererEpoch } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation-gate.js';
import {
    EditorProbe,
    AlternateEditorProbe,
    InvalidEditorProbe,
    EDITOR_PROBE_CONTEXT,
} from '../out-tsc/tests/tests/fixtures/editor-presentations.js';
import {
    DEFAULT_THEME,
    FieldProbe,
    NonStandaloneProbe,
    CommonFieldFrameProbe,
} from '../out-tsc/tests/tests/fixtures/theme-components.js';

test('editor catalog has thirteen semantic keys and independent active/Default/legacy resolution', () => {
    assert.equal(EDITOR_KEYS.length, 13);
    assert.ok(Object.isFrozen(EDITOR_KEYS));
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, editors: { 'field.STRING': EditorProbe } },
            {
                id: 'external',
                cssClass: 'theme-external',
                editors: { 'field.TEXT': AlternateEditorProbe },
            },
        ]),
    });
    try {
        const resolver = injector.get(ThemeResolver),
            theme = injector.get(ThemeService);
        assert.deepEqual(resolver.resolveEditor('field.STRING'), {
            key: 'field.STRING',
            component: EditorProbe,
            source: 'default',
        });
        theme.activate('external');
        assert.equal(resolver.resolveEditor('field.TEXT').component, AlternateEditorProbe);
        assert.equal(resolver.resolveEditor('field.TEXT').source, 'active');
        assert.equal(resolver.resolveEditor('field.STRING').component, EditorProbe);
        for (const key of EDITOR_KEYS.filter(
            (key) => !['field.STRING', 'field.TEXT'].includes(key),
        )) {
            const result = resolver.resolveEditor(key);
            assert.equal(result.source, 'legacy');
            assert.equal(result.component, AurEditorValuePresentation);
            assert.ok(Object.isFrozen(result));
        }
        assert.throws(() => resolver.resolveEditor('field.INT64'), /Unknown editor key/);
        assert.equal(theme.activate('unknown'), false);
        assert.equal(resolver.resolveEditor('field.STRING').source, 'default');
    } finally {
        injector.destroy();
    }
});

test('editor registration detaches/freeze maps, preserves omissions and rejects malformed supplied entries', () => {
    const editors = { 'field.STRING': EditorProbe };
    const registry = new ThemeRegistry([
        DEFAULT_THEME,
        { id: 'external', cssClass: 'theme-external', editors },
    ]);
    editors['field.STRING'] = AlternateEditorProbe;
    assert.equal(registry.require('external').editors['field.STRING'], EditorProbe);
    assert.ok(Object.isFrozen(registry.require('external').editors));
    assert.deepEqual(Object.keys(registry.require('default').editors), []);
    for (const invalid of [
        null,
        [],
        1,
        Object.create({ 'field.STRING': EditorProbe }),
        { typo: EditorProbe },
        { 'field.STRING': undefined },
        { 'field.STRING': FieldProbe },
        { 'field.STRING': NonStandaloneProbe },
        { 'field.STRING': InvalidEditorProbe },
        { [Symbol('wrong')]: EditorProbe },
        Object.defineProperty({}, 'field.STRING', { value: EditorProbe }),
        Object.defineProperty({}, 'field.STRING', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([{ ...DEFAULT_THEME, editors: invalid }]),
            (error) => error.message !== 'getter invoked',
        );
    }
    const reused = new ThemeRegistry(registry.all);
    assert.ok(Object.isFrozen(reused.require('default').editors));
    assert.equal(reused.require('external').editors['field.STRING'], EditorProbe);
});

test('presentation snapshots retain exact text and opaque references while isolating all display data', () => {
    const source = structuredSource();
    const snapshot = snapshotEditorContext(source);
    assert.equal(snapshot.binding, source.binding);
    assert.equal(snapshot.observe, source.observe);
    assert.equal(snapshot.surfaces[0].identity, source.surfaces[0].identity);
    assert.equal(snapshot.surfaces[0].text, ' +001.230000000000000000e-\r\n');
    source.surfaces[0].access.describedBy.push('later');
    source.surfaces[1].options[0].label = 'Changed';
    assert.deepEqual(snapshot.surfaces[0].access.describedBy, ['feedback']);
    assert.equal(snapshot.surfaces[1].options[0].label, 'Text "01"');
    for (const value of [
        snapshot,
        snapshot.surfaces,
        snapshot.surfaces[0],
        snapshot.surfaces[0].access,
        snapshot.surfaces[0].access.describedBy,
        snapshot.surfaces[1].options,
        snapshot.surfaces[1].options[0],
        snapshot.paging,
    ])
        assert.ok(Object.isFrozen(value));
    for (const invalid of [
        { ...source, binding: undefined },
        { ...source, surfaces: [source.surfaces[0], source.surfaces[0]] },
        { ...source, surfaces: [{ ...source.surfaces[0], text: 1 }] },
        { ...source, surfaces: Array(1) },
        { ...source, paging: null },
        { ...source, surfaces: [{ ...source.surfaces[1], selected: 'unknown' }] },
        {
            ...source,
            surfaces: [
                {
                    ...source.surfaces[1],
                    options: [source.surfaces[1].options[0], source.surfaces[1].options[0]],
                },
            ],
        },
        {
            ...source,
            surfaces: [{ ...source.surfaces[1], kind: 'renderer' }],
            attachRenderer: undefined,
        },
    ])
        assert.throws(() => snapshotEditorContext(invalid), /Invalid editor/);
});

function structuredSource() {
    const access = (id) => ({
        id,
        label: id,
        describedBy: ['feedback'],
        disabled: false,
        readOnly: false,
        invalid: false,
    });
    return {
        ...EDITOR_PROBE_CONTEXT,
        binding: createEditorBindingIdentity(),
        surfaces: [
            {
                kind: 'text',
                role: 'draft',
                identity: createEditorSurfaceIdentity(),
                access: access('draft'),
                text: ' +001.230000000000000000e-\r\n',
                multiline: true,
            },
            {
                kind: 'selection',
                role: 'value',
                identity: createEditorSurfaceIdentity(),
                access: access('choice'),
                selected: 'a',
                options: [
                    { token: 'a', label: 'Text "01"', disabled: false },
                    { token: 'b', label: 'Other', disabled: false },
                ],
            },
        ],
        paging: { previous: false, next: true, busy: false },
    };
}

test('captured edits/pages reject replaced bindings, mounts and surfaces without discarding rapid input', async () => {
    const events = [],
        reconciled = [],
        implementation = {};
    const gate = new EditorPresentationGate((surface) => reconciled.push(surface));
    let source = structuredSource();
    source.observe = (observation) => {
        events.push(observation);
        return { admitted: true, reconcile: 'none' };
    };
    const original = gate.update(source, implementation).context;
    const text = { kind: 'text', surface: source.surfaces[0].identity, text: '1e-' };
    const selection = { kind: 'selection', surface: source.surfaces[1].identity, token: 'a' };
    const page = { kind: 'page', direction: 'next' };
    for (const value of ['1', '1e', '1e-', '9007199254740993.000000001']) {
        source = {
            ...source,
            surfaces: [{ ...source.surfaces[0], text: value }, source.surfaces[1]],
        };
        gate.update(source, implementation);
        assert.equal(original.observe({ ...text, text: value }).admitted, true);
    }
    source = {
        ...source,
        surfaces: [
            source.surfaces[0],
            { ...source.surfaces[1], options: [...source.surfaces[1].options].reverse() },
        ],
    };
    gate.update(source, implementation);
    await Promise.resolve();
    assert.equal(original.observe(selection).admitted, false);
    assert.equal(original.observe(page).admitted, false);
    assert.equal(original.observe(text).admitted, true, 'unrelated draft remains current');
    assert.deepEqual(reconciled, [selection.surface]);
    const current = gate.update(source, implementation).context;
    gate.update({ ...source, binding: createEditorBindingIdentity() }, implementation);
    assert.equal(current.observe(text).admitted, false);
    assert.equal(current.observe(page).admitted, false);
    const live = gate.update(source, implementation).context;
    gate.update(source, {});
    assert.equal(live.observe(text).admitted, false);
    assert.equal(live.observe(page).admitted, false);
    const mounted = gate.update(source, implementation).context;
    gate.destroy();
    assert.equal(mounted.observe(text).admitted, false);
    assert.equal(events.length, 5);
});

test('current restrictions, option tokens, host rejection and paging guard reconciliation explicitly', () => {
    const events = [],
        reconciled = [],
        gate = new EditorPresentationGate((surface) => reconciled.push(surface));
    let source = structuredSource();
    source.observe = (observation) => {
        events.push(observation);
        return { admitted: false, reconcile: 'surface' };
    };
    const projected = gate.update(source, EditorProbe).context,
        surface = source.surfaces[0].identity;
    assert.equal(projected.observe({ kind: 'text', surface, text: 'draft' }).admitted, false);
    assert.deepEqual(reconciled, [surface]);
    assert.equal(projected.observe({ kind: 'text', surface, text: 1 }).admitted, false);
    source = {
        ...source,
        surfaces: [
            { ...source.surfaces[0], access: { ...source.surfaces[0].access, readOnly: true } },
            source.surfaces[1],
        ],
    };
    gate.update(source, EditorProbe);
    assert.equal(projected.observe({ kind: 'text', surface, text: 'blocked' }).admitted, false);
    assert.equal(projected.observe({ kind: 'page', direction: 'next' }).admitted, false);
    assert.equal(
        projected.observe({ kind: 'selection', surface: source.surfaces[1].identity, token: '01' })
            .admitted,
        false,
    );
    assert.equal(events.length, 1);
    const selection = source.surfaces[1];
    gate.update({ ...source, surfaces: [selection] }, EditorProbe);
    assert.equal(projected.observe({ kind: 'text', surface, text: 'removed' }).admitted, false);
});

test('delegated attachment receives canonical restrictions rather than a presentation-supplied copy', () => {
    const source = structuredSource();
    const renderer = {
        kind: 'renderer',
        role: 'value',
        identity: createEditorSurfaceIdentity(),
        access: {
            id: 'delegated',
            label: 'Delegated',
            describedBy: [],
            invalid: false,
            disabled: true,
            readOnly: true,
        },
    };
    const received = [],
        updated = [];
    source.surfaces.push(renderer);
    source.attachRenderer = (_target, surface) => {
        received.push(surface);
        return {
            update(context, surface) {
                updated.push({ context, surface });
            },
            focus() {
                return false;
            },
            active() {
                return false;
            },
            reconcile() {},
            destroy() {},
        };
    };
    const gate = new EditorPresentationGate(() => {});
    const projection = gate.update(source, EditorProbe).context;
    const forged = {
        ...renderer,
        access: { ...renderer.access, disabled: false, readOnly: false },
    };
    const attachment = projection.attachRenderer({}, forged);
    attachment.update({ ...projection, surfaces: [forged] }, forged);
    assert.equal(received[0].access.disabled, true);
    assert.equal(received[0].access.readOnly, true);
    assert.ok(Object.isFrozen(received[0]));
    assert.equal(updated[0].surface.access.disabled, true);
    assert.equal(updated[0].surface.access.readOnly, true);
    assert.equal(updated[0].context, projection);
    assert.equal(
        updated[0].surface,
        projection.surfaces.find((s) => s.identity === renderer.identity),
    );
});

test('delegated capabilities retire with their mount/surface and never mount or update a replacement owner', () => {
    const gate = new EditorPresentationGate(() => {}),
        implementation = {};
    let source = structuredSource();
    const identity = createEditorSurfaceIdentity();
    const renderer = {
        kind: 'renderer',
        role: 'value',
        identity,
        access: {
            id: 'resource',
            label: 'Resource',
            describedBy: [],
            invalid: false,
            disabled: false,
            readOnly: false,
        },
    };
    const calls = [];
    source.surfaces.push(renderer);
    source.attachRenderer = (_target, surface) => {
        calls.push(['mount', surface.access.id]);
        return {
            update(context, surface) {
                calls.push(['update', context.binding, surface.access]);
            },
            focus() {
                calls.push(['focus']);
                return true;
            },
            active() {
                calls.push(['active']);
                return true;
            },
            reconcile() {
                calls.push(['reconcile']);
            },
            destroy() {
                calls.push(['destroy']);
            },
        };
    };
    const first = gate.update(source, implementation).context;
    const attachment = first.attachRenderer({}, renderer);
    assert.throws(
        () => first.attachRenderer({}, { ...renderer, identity: createEditorSurfaceIdentity() }),
        /unknown/,
    );
    source = {
        ...source,
        surfaces: source.surfaces.map((s) =>
            s.identity === identity ? { ...s, access: { ...s.access, readOnly: true } } : s,
        ),
    };
    const current = gate.update(source, implementation).context;
    assert.equal(
        editorRendererEpoch(first, identity),
        editorRendererEpoch(current, identity),
        'ordinary restrictions retain the instance',
    );
    attachment.update(first, renderer);
    assert.equal(calls.at(-1)[2].readOnly, true);
    const count = calls.length;
    const replacement = gate.update(
        { ...source, binding: createEditorBindingIdentity() },
        implementation,
    ).context;
    assert.throws(() => first.attachRenderer({}, renderer), /Retired/);
    attachment.update(replacement, renderer);
    assert.equal(attachment.focus(), false);
    assert.equal(attachment.active(), false);
    attachment.reconcile();
    assert.equal(calls.length, count);
    attachment.destroy();
    attachment.destroy();
    assert.equal(calls.length, count + 1);
    assert.deepEqual(calls.at(-1), ['destroy']);
    const live = replacement.attachRenderer({}, renderer);
    const removed = gate.update(
        {
            ...source,
            binding: replacement.binding,
            surfaces: source.surfaces.filter((s) => s.identity !== identity),
        },
        implementation,
    ).context;
    assert.throws(() => replacement.attachRenderer({}, renderer), /Retired/);
    live.update(removed, renderer);
    assert.equal(live.focus(), false);
    const readded = gate.update(
        { ...source, binding: replacement.binding },
        implementation,
    ).context;
    assert.notEqual(
        editorRendererEpoch(replacement, identity),
        editorRendererEpoch(readded, identity),
    );
    assert.throws(() => replacement.attachRenderer({}, renderer), /Retired/);
    const resource = readded.attachRenderer({}, renderer);
    const renamed = gate.update(
        {
            ...source,
            binding: replacement.binding,
            surfaces: source.surfaces.map((s) =>
                s.identity === identity ? { ...s, access: { ...s.access, id: 'renamed' } } : s,
            ),
        },
        implementation,
    ).context;
    assert.notEqual(
        editorRendererEpoch(readded, identity),
        editorRendererEpoch(renamed, identity),
        'a changed delegated target remounts',
    );
    resource.update(renamed, renderer);
    assert.equal(resource.focus(), false);
    const mounted = renamed.attachRenderer(
        {},
        renamed.surfaces.find((s) => s.identity === identity),
    );
    gate.update({ ...source, binding: replacement.binding }, {});
    assert.equal(mounted.focus(), false);
    gate.destroy();
    assert.throws(() => renamed.attachRenderer({}, renderer), /Retired/);
    live.destroy();
    resource.destroy();
    mounted.destroy();
});

test('a channel transition renews the delegated resource epoch even with an unchanged surface token', () => {
    const gate = new EditorPresentationGate(() => {}),
        implementation = {};
    const source = structuredSource(),
        updates = [];
    const surface = {
        kind: 'renderer',
        role: 'value',
        identity: createEditorSurfaceIdentity(),
        access: {
            id: 'resource',
            label: 'Resource',
            describedBy: [],
            invalid: false,
            disabled: false,
            readOnly: false,
        },
    };
    source.surfaces.push(surface);
    source.attachRenderer = () => ({
        update(context) {
            updates.push(context.channel);
        },
        focus() {
            return true;
        },
        active() {
            return false;
        },
        reconcile() {},
        destroy() {},
    });
    const lossless = gate.update(source, implementation).context;
    const old = lossless.attachRenderer({}, surface);
    const scalar = gate.update({ ...source, channel: 'scalar' }, implementation).context;
    assert.notEqual(
        editorRendererEpoch(lossless, surface.identity),
        editorRendererEpoch(scalar, surface.identity),
    );
    old.update(scalar, surface);
    assert.deepEqual(updates, []);
    assert.throws(() => lossless.attachRenderer({}, surface), /Retired/);
    const current = scalar.attachRenderer({}, surface);
    current.update(lossless, surface);
    assert.deepEqual(updates, ['scalar']);
    old.destroy();
    current.destroy();
    gate.destroy();
});

test('compact label hint is retained without changing the accessible name or exact value', () => {
    const source = structuredSource();
    source.surfaces[0].access.compactLabel = true;
    const snapshot = snapshotEditorContext(source);
    assert.equal(snapshot.surfaces[0].access.compactLabel, true);
    assert.equal(snapshot.surfaces[0].access.label, source.surfaces[0].access.label);
    assert.equal(snapshot.surfaces[0].text, source.surfaces[0].text);
    source.surfaces[0].access.compactLabel = 'yes';
    assert.throws(() => snapshotEditorContext(source), /Invalid editor surface/);
});

test('optional dirty metadata is copied without changing surface identity or editing protocol', () => {
    const source = structuredSource();
    source.surfaces[0].access.dirty = true;
    const snapshot = snapshotEditorContext(source);
    assert.equal(snapshot.surfaces[0].access.dirty, true);
    assert.equal(snapshot.surfaces[0].identity, source.surfaces[0].identity);
    assert.equal(snapshot.surfaces[0].text, source.surfaces[0].text);
    source.surfaces[0].access.dirty = false;
    assert.equal(snapshot.surfaces[0].access.dirty, true);
    assert.equal(snapshotEditorContext(source).surfaces[0].access.dirty, false);
    source.surfaces[0].access.dirty = 'yes';
    assert.throws(() => snapshotEditorContext(source), /Invalid editor surface/);
});

test('controlled editor families reuse sparse scope resolution and preserve the legacy typed catalogue', () => {
    const defaultTheme = {
        ...DEFAULT_THEME,
        presentationFamilies: { editor: { common: EditorProbe } },
    };
    const active = {
        id: 'editor-family',
        cssClass: 'theme-family',
        editors: { 'field.TEXT': EditorProbe, 'field.INTEGER': EditorProbe },
        presentationFamilies: {
            editor: {
                common: AlternateEditorProbe,
                types: { 'field.INTEGER': AlternateEditorProbe },
                instances: { customer_name: EditorProbe, undefined: EditorProbe },
            },
            fieldFrame: { common: CommonFieldFrameProbe },
        },
    };
    const root = Injector.create({ providers: provideThemeRuntime([defaultTheme, active]) });
    const local = Injector.create({
        parent: root,
        providers: [providePresentationFamilies({ editor: { common: EditorProbe } })],
    });
    const child = Injector.create({
        parent: local,
        providers: [
            providePresentationFamilies({ editor: { instances: { exact: AlternateEditorProbe } } }),
        ],
    });
    try {
        const resolver = root.get(ThemeResolver);
        for (const key of EDITOR_KEYS) {
            assert.equal(resolver.resolveEditor(key).component, EditorProbe);
            assert.equal(resolver.resolveEditor(key).source, 'default');
        }
        root.get(ThemeService).activate(active.id);
        for (const key of EDITOR_KEYS) {
            assert.equal(
                resolver.resolveEditorComponent(key, undefined),
                key === 'field.TEXT' ? EditorProbe : AlternateEditorProbe,
            );
        }
        assert.equal(resolver.resolveEditor('field.INTEGER').source, 'active');
        assert.equal(resolver.resolveEditorComponent('field.STRING', 'customer_name'), EditorProbe);
        assert.equal(
            resolver.resolveEditorComponent('field.STRING', 'customer_name_other'),
            AlternateEditorProbe,
        );
        assert.equal(resolver.resolveEditorComponent('field.STRING', 'undefined'), EditorProbe);
        const scopes = runInInjectionContext(child, injectPresentationFamilyOverrides);
        assert.equal(child.get(ThemeResolver), resolver);
        assert.equal(
            resolver.resolveEditorComponent('field.STRING', 'exact', scopes),
            AlternateEditorProbe,
        );
        assert.equal(
            resolver.resolveEditorComponent('field.INTEGER', 'other', scopes),
            EditorProbe,
        );
        assert.equal(
            resolver.resolvePresentationSlot('fieldFrame', 'field.PASSWORD', 'secret', scopes),
            CommonFieldFrameProbe,
        );
        assert.equal(resolver.resolve('field.PASSWORD'), DEFAULT_THEME.overrides['field.PASSWORD']);
        assert.throws(
            () => resolver.resolveEditorComponent('field.PASSWORD', 'secret'),
            /Unknown editor key/,
        );
    } finally {
        child.destroy();
        local.destroy();
        root.destroy();
    }
});

test('typed editor family admission is shared with the existing catalogue and isolated from projecting slots', () => {
    const family = { common: EditorProbe, types: { 'field.STRING': AlternateEditorProbe } };
    const registry = new ThemeRegistry([
        DEFAULT_THEME,
        { id: 'editor-family', cssClass: 'theme-family', presentationFamilies: { editor: family } },
    ]);
    family.common = AlternateEditorProbe;
    family.types['field.STRING'] = EditorProbe;
    const snapshot = registry.require('editor-family').presentationFamilies.editor;
    assert.equal(snapshot.common, EditorProbe);
    assert.equal(snapshot.types['field.STRING'], AlternateEditorProbe);
    assert(Object.isFrozen(snapshot));
    assert(Object.isFrozen(snapshot.types));
    for (const editor of [
        { common: CommonFieldFrameProbe },
        { common: InvalidEditorProbe },
        { types: { 'field.PASSWORD': EditorProbe } },
        { instances: { secret: FieldProbe } },
    ]) {
        assert.throws(() => providePresentationFamilies({ editor }), /editor presentation/);
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { id: 'bad-editor', cssClass: 'theme-bad', presentationFamilies: { editor } },
                ]),
            /editor presentation/,
        );
    }
    assert.throws(
        () => providePresentationFamilies({ fieldFrame: { common: EditorProbe } }),
        /projecting presentation family/,
    );
});
