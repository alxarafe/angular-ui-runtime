import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    EDITOR_KEYS,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
    AurEditorValuePresentation,
    createEditorBindingIdentity,
    createEditorSurfaceIdentity,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { snapshotEditorContext } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation.js';
import { EditorPresentationGate } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation-gate.js';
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
