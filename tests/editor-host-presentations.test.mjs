import {
    documentEditorIdentity,
    retireDocumentEditors,
} from '../out-tsc/tests/projects/ui-runtime/src/editor/document-editor-lifetime.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { DestroyRef, Injector, runInInjectionContext, signal } from '@angular/core';
import { DocumentInput } from '../out-tsc/tests/projects/ui-runtime/src/editor/document-input.js';
import { DocumentControl } from '../out-tsc/tests/projects/ui-runtime/src/editor/document-control.js';
import { ScalarEditor } from '../out-tsc/tests/projects/ui-runtime/src/editor/scalar-editor.js';
import { DocumentPresentationIdentities } from '../out-tsc/tests/projects/ui-runtime/src/editor/document-presentation.js';
import { EditorPresentationGate } from '../out-tsc/tests/projects/ui-runtime/src/editor/editor-presentation-gate.js';
import { PresencePresentationGate } from '../out-tsc/tests/projects/ui-runtime/src/editor/presence-presentation-gate.js';
import {
    AurI18n,
    AurPresencePresentation,
    ThemeResolver,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DEFAULT_THEME, FieldProbe } from '../out-tsc/tests/tests/fixtures/theme-components.js';

function host(Type, context, inputs = {}, themes = [DEFAULT_THEME], controls = []) {
    const injector = Injector.create({
        providers: [
            ...provideThemeRuntime(themes, controls),
            { provide: AurI18n, useValue: new AurI18n() },
            { provide: DestroyRef, useValue: { destroyed: false, onDestroy: () => () => {} } },
        ],
    });
    const component = runInInjectionContext(injector, () => new Type());
    const state = signal(context);
    Object.assign(component, {
        context: state,
        ...Object.fromEntries(Object.entries(inputs).map(([key, value]) => [key, () => value])),
    });
    const edits = [];
    (component.editChange ?? component.valueChange).subscribe((value) => edits.push(value));
    const gate = new EditorPresentationGate(
        () => {},
        () => update(),
    );
    const update = () =>
        gate.update(
            component.presentation(),
            injector.get(ThemeResolver).resolveEditor(component.presentation().key).component,
        );
    return {
        component,
        state,
        edits,
        update,
        close: () => {
            gate.destroy();
            injector.destroy();
        },
    };
}
const context = (input) => ({ id: 'exact', label: 'Exact', value: null, documentInput: input });

for (const key of [
    'STRING',
    'TEXT',
    'INTEGER',
    'DECIMAL',
    'UUID',
    'DATE',
    'TIME',
    'DATETIME',
    'BINARY',
]) {
    test(`document ${key} uses its catalog entry and preserves exact drafts through the guarded port`, () => {
        const text = ' +001.230000000000000000e-\r\n e\u0301 ';
        const h = host(DocumentInput, context({ kind: 'raw', text }), {
            editorKey: `field.${key}`,
            multiline: ['TEXT', 'BINARY'].includes(key),
        });
        try {
            const port = h.update().context;
            assert.equal(port.key, `field.${key}`);
            assert.equal(port.channel, 'lossless');
            assert.equal(port.surfaces[0].text, text);
            assert.deepEqual(h.edits, []);
            port.observe({ kind: 'text', surface: port.surfaces[0].identity, text: text + '1' });
            assert.deepEqual(h.edits, [{ kind: 'raw', text: text + '1' }]);
            h.state.set({ ...h.state(), readOnly: true });
            assert.equal(
                port.observe({ kind: 'text', surface: port.surfaces[0].identity, text: 'blocked' })
                    .admitted,
                false,
            );
            assert.equal(h.edits.length, 1);
        } finally {
            h.close();
        }
    });
}

test('boolean switches protocol without coercing an invalid draft or admitting its retired checkbox', () => {
    const h = host(DocumentInput, context({ kind: 'value', value: false }), {
        editorKey: 'field.BOOLEAN',
        boolean: true,
    });
    try {
        const old = h.update().context;
        assert.equal(old.surfaces[0].kind, 'boolean');
        old.observe({ kind: 'boolean', surface: old.surfaces[0].identity, checked: true });
        assert.deepEqual(h.edits, [{ kind: 'value', value: true }]);
        h.state.set(context({ kind: 'raw', text: 'false?' }));
        const next = h.update().context;
        assert.equal(next.surfaces[0].text, 'false?');
        assert.equal(
            old.observe({ kind: 'boolean', surface: old.surfaces[0].identity, checked: true })
                .admitted,
            false,
        );
    } finally {
        h.close();
    }
});

test('choice-selector keeps the draft alive across page replacement and retires captured pages', () => {
    const h = host(
        DocumentInput,
        {
            ...context({ kind: 'raw', text: 'unknown' }),
            selector: { options: [{ value: '01', label: 'One' }], previous: false, next: true },
        },
        { enumeration: true, editorKey: 'choice-selector' },
    );
    h.component.synchronousRenderer = true;
    const pages = [];
    h.component.pageChange.subscribe((value) => pages.push(value));
    try {
        const old = h.update().context;
        assert.equal(old.key, 'choice-selector');
        assert.equal(old.surfaces[0].kind, 'renderer');
        const draft = old.surfaces[1];
        h.state.set({
            ...h.state(),
            selector: { options: [{ value: '02', label: 'Two' }], previous: true, next: true },
        });
        h.update();
        assert.equal(old.observe({ kind: 'page', direction: 'next' }).admitted, false);
        assert.equal(
            old.observe({ kind: 'text', surface: draft.identity, text: 'still exact' }).admitted,
            true,
        );
        assert.deepEqual(h.edits, [{ kind: 'raw', text: 'still exact' }]);
        assert.deepEqual(pages, []);
    } finally {
        h.close();
    }
});

test('native DATE/TIME assistance adapts admitted observations and restores ignored input', () => {
    for (const [type, text, expected] of [
        ['date', '2024-02-29', '2024-02-29'],
        ['time', '12:34', '12:34:00'],
    ]) {
        const h = host(
            DocumentInput,
            {
                ...context({ kind: 'raw', text: 'invalid' }),
                timeDefinition: {
                    type: 'TIME',
                    required: false,
                    nullable: true,
                    format: 'local-time',
                    fractionalDigits: 0,
                },
            },
            { [type]: true, editorKey: `field.${type.toUpperCase()}` },
        );
        try {
            const port = h.update().context;
            const native = port.surfaces.find((s) => s.kind === 'native');
            assert.ok(native);
            assert.equal(native.text, '');
            assert.equal(
                port.observe({ kind: 'native-input', surface: native.identity, text }).admitted,
                true,
            );
            assert.deepEqual(h.edits, [{ kind: 'raw', text: expected }]);
            assert.deepEqual(
                port.observe({ kind: 'native-input', surface: native.identity, text: '' }),
                { admitted: false, reconcile: 'surface' },
            );
        } finally {
            h.close();
        }
    }
});

test('target changes retire all captured observations even for manually controlled contexts', () => {
    const h = host(DocumentInput, context({ kind: 'raw', text: 'one' }));
    try {
        const old = h.update().context;
        h.state.set({ ...h.state(), id: 'replacement' });
        h.update();
        assert.equal(
            old.observe({ kind: 'text', surface: old.surfaces[0].identity, text: 'stale' })
                .admitted,
            false,
        );
        assert.deepEqual(h.edits, []);
    } finally {
        h.close();
    }
});

test('scalar fields retain artifact delegation and expose only a scalar catalog context', () => {
    const h = host(
        ScalarEditor,
        { id: 'scalar', label: 'Scalar', value: '01' },
        { field: { id: 'f', path: [], artifact: 'field.INTEGER' } },
    );
    try {
        const port = h.update().context;
        assert.equal(port.key, 'field.INTEGER');
        assert.equal(port.channel, 'scalar');
        assert.equal(port.surfaces[0].kind, 'renderer');
        assert.deepEqual(h.edits, []);
    } finally {
        h.close();
    }
});

test('removed surface identities are never resurrected', () => {
    const identities = new DocumentPresentationIdentities();
    identities.binding(context({ kind: 'absent' }));
    const original = identities.surface('draft');
    identities.retain([]);
    assert.notEqual(identities.surface('draft'), original);
});

test('optional-control composes exact positional selection and independent draft under one catalog port', () => {
    const domain = { semantic: 'host-exact', values: [null, '', false, 'false', '01'] };
    const control = { id: 'optional', domain };
    const theme = { ...DEFAULT_THEME, controls: { optional: { component: FieldProbe, domain } } };
    const h = host(
        DocumentControl,
        { ...context({ kind: 'raw', text: 'outside' }), control: { domain } },
        { field: { id: 'f', path: [], kind: 'control', controlId: 'optional' } },
        [theme],
        [control],
    );
    try {
        const old = h.update().context;
        assert.equal(old.key, 'optional-control');
        assert.equal(old.surfaces[0].kind, 'selection');
        assert.equal(old.surfaces[0].selected, '');
        assert.equal(old.surfaces[0].options[0].disabled, true);
        assert.equal(old.surfaces[1].text, 'outside');
        assert.deepEqual(
            old.observe({ kind: 'selection', surface: old.surfaces[0].identity, token: '2' }),
            { admitted: true, reconcile: 'none' },
        );
        assert.deepEqual(h.edits, [{ kind: 'value', value: false }]);
        h.state.set({
            ...h.state(),
            control: { domain: { ...domain, values: [null, '', 'false', false, '01'] } },
        });
        h.update();
        assert.equal(
            old.observe({ kind: 'selection', surface: old.surfaces[0].identity, token: '2' })
                .admitted,
            false,
        );
        assert.equal(
            old.observe({ kind: 'text', surface: old.surfaces[1].identity, text: 'exact draft' })
                .admitted,
            true,
        );
        assert.deepEqual(h.edits.at(-1), { kind: 'raw', text: 'exact draft' });
        h.state.set({ ...h.state(), documentInput: { kind: 'value', value: '01' } });
        const scalar = h.update().context;
        assert.equal(scalar.surfaces[0].kind, 'renderer');
        assert.equal(scalar.surfaces[1].text, '01');
    } finally {
        h.close();
    }
});

test('compact optional controls omit redundant drafts but retain lossless recovery', () => {
    const domain = { semantic: 'host-exact', values: [true, false] };
    const control = { id: 'optional', domain };
    const theme = { ...DEFAULT_THEME, controls: { optional: { component: FieldProbe, domain } } };
    const h = host(
        DocumentControl,
        { ...context({ kind: 'value', value: true }), control: { domain }, clearAction: 'none' },
        { field: { id: 'f', path: [], kind: 'control', controlId: 'optional' } },
        [theme],
        [control],
    );
    try {
        const initial = h.update().context;
        assert.deepEqual(
            initial.surfaces.map((surface) => surface.kind),
            ['renderer'],
        );
        h.state.set({ ...h.state(), documentInput: { kind: 'raw', text: 'not-a-boolean' } });
        const recovery = h.update().context;
        assert.deepEqual(
            recovery.surfaces.map((surface) => surface.kind),
            ['selection', 'text'],
        );
        assert.equal(recovery.surfaces[1].text, 'not-a-boolean');
        h.state.set({ ...h.state(), documentInput: { kind: 'value', value: false } });
        assert.deepEqual(
            h.update().context.surfaces.map((surface) => surface.kind),
            ['renderer'],
        );
        assert.equal(
            recovery.observe({
                kind: 'text',
                surface: recovery.surfaces[1].identity,
                text: 'stale',
            }).admitted,
            false,
        );
        assert.deepEqual(h.edits, []);
        h.state.set({ ...h.state(), clearAction: undefined });
        const technical = h.update().context;
        assert.deepEqual(
            technical.surfaces.map((surface) => surface.kind),
            ['renderer', 'text'],
        );
        assert.equal(technical.surfaces[1].text, 'false');
    } finally {
        h.close();
    }
});

test('document lifetime retirement revokes delegated attachment factories before host refresh', () => {
    const owner = {};
    const editingIdentity = documentEditorIdentity(owner, [{ kind: 'property', name: 'exact' }]);
    const h = host(
        DocumentInput,
        { ...context({ kind: 'value', value: '01' }), editingIdentity, choices: ['01'] },
        { enumeration: true },
    );
    try {
        const port = h.update().context;
        assert.equal(port.binding, editingIdentity);
        retireDocumentEditors(owner);
        assert.throws(() => port.attachRenderer({}, port.surfaces[0]), /Retired/);
        assert.deepEqual(h.edits, []);
    } finally {
        h.close();
    }
});

function presencePort(h) {
    const gate = new PresencePresentationGate(
        () => {},
        () => update(),
    );
    const update = () => gate.update(h.component.presence(), AurPresencePresentation);
    return { update, close: () => gate.destroy() };
}

test('presence host preserves exact slot distinctions and explicit operations independently of value surfaces', () => {
    const h = host(DocumentInput, context({ kind: 'raw', text: '' }), {
        editorKey: 'field.INTEGER',
    });
    const p = presencePort(h);
    try {
        const initial = h.update().context;
        const port = p.update().context;
        assert.equal(port.binding, initial.binding);
        assert.equal(port.state, 'draft');
        assert.equal(port.stateLabel, 'Draft');
        assert.deepEqual(
            port.actions.map((action) => action.id),
            ['unset', 'set-null', 'empty-text'],
        );
        for (const [input, state] of [
            [{ kind: 'absent' }, 'absent'],
            [{ kind: 'value', value: null }, 'null'],
            [{ kind: 'value', value: '' }, 'present'],
            [{ kind: 'raw', text: '' }, 'draft'],
            [{ kind: 'value', value: '18446744073709551615' }, 'present'],
        ]) {
            h.state.set(context(input));
            assert.equal(p.update().context.state, state);
            assert.deepEqual(h.state().documentInput, input);
        }
        assert.deepEqual(h.edits, []);
        const updated = h.update().context;
        assert.equal(updated.surfaces[0].identity, initial.surfaces[0].identity);
        h.component.i18n.setLanguage('es');
        const translated = p.update().context;
        assert.equal(translated.stateLabel, 'Valor');
        assert.equal(translated.actions[0].accessibleLabel, 'Omitir Exact');
        assert.equal(port.request('unset'), true);
        assert.equal(port.request('set-null'), true);
        assert.equal(port.request('empty-text'), true);
        assert.deepEqual(h.edits, [
            { kind: 'absent' },
            { kind: 'value', value: null },
            { kind: 'value', value: '' },
        ]);
        assert.equal(h.state().documentInput.value, '18446744073709551615');
        assert.equal(h.update().context.surfaces[0].identity, initial.surfaces[0].identity);
    } finally {
        p.close();
        h.close();
    }
});

test('selector presence preserves unknown values, restrictions and scalar/lossless channel retirement', () => {
    const h = host(
        DocumentInput,
        {
            ...context({ kind: 'value', value: 'unknown' }),
            selector: { options: [], previous: false, next: false },
        },
        { enumeration: true, editorKey: 'choice-selector' },
    );
    const legacy = signal(false);
    h.component.legacy = legacy;
    const p = presencePort(h);
    try {
        const lossless = p.update().context;
        assert.equal(lossless.state, 'unknown');
        legacy.set(true);
        assert.equal(lossless.request('set-null'), false);
        const scalar = p.update().context;
        assert.deepEqual(
            scalar.actions.map((action) => action.id),
            ['set-null', 'empty-text'],
        );
        assert.equal(scalar.request('unset'), false);
        assert.equal(scalar.request('set-null'), true);
        legacy.set(false);
        assert.equal(scalar.request('empty-text'), false);
        assert.equal(lossless.request('empty-text'), false);
        const current = p.update().context;
        h.state.set({ ...h.state(), selector: { ...h.state().selector, busy: true } });
        assert.equal(current.request('set-null'), false);
        h.state.set({ ...h.state(), selector: { ...h.state().selector, busy: false } });
        assert.equal(current.request('set-null'), false);
        const available = p.update().context;
        assert.equal(available.request('empty-text'), true);
        assert.deepEqual(h.edits, [
            { kind: 'value', value: null },
            { kind: 'value', value: '' },
        ]);
    } finally {
        p.close();
        h.close();
    }
});

test('presence-only adapter rejects readonly, disabled and retired document requests', () => {
    const owner = {};
    const identity = documentEditorIdentity(owner, [{ kind: 'property', name: 'exact' }]);
    const h = host(
        DocumentInput,
        { ...context({ kind: 'raw', text: 'exact' }), editingIdentity: identity },
        { presenceOnly: true },
    );
    const p = presencePort(h);
    try {
        const old = p.update().context;
        h.state.set({ ...h.state(), readOnly: true });
        assert.equal(old.request('unset'), false);
        h.state.set({ ...h.state(), readOnly: false, disabled: true });
        assert.equal(p.update().context.request('set-null'), false);
        h.state.set({ ...h.state(), disabled: false });
        const active = p.update().context;
        assert.equal(active.binding, identity);
        retireDocumentEditors(owner);
        assert.equal(active.request('empty-text'), false);
        assert.deepEqual(h.edits, []);
    } finally {
        p.close();
        h.close();
    }
});

test('compact DATE shows one native editor and preserves unrepresentable recovery drafts', () => {
    const h = host(
        DocumentInput,
        { ...context({ kind: 'value', value: '2026-12-06' }), clearAction: 'none' },
        { date: true, editorKey: 'field.DATE' },
    );
    try {
        const initial = h.update().context;
        assert.equal(initial.surfaces.length, 1);
        const native = initial.surfaces[0];
        assert.equal(native.kind, 'native');
        assert.equal(native.text, '2026-12-06');
        assert.equal(native.access.label, 'Exact');
        assert.equal(
            initial.observe({ kind: 'native-input', surface: native.identity, text: '2026-12-09' })
                .admitted,
            true,
        );
        assert.deepEqual(h.edits, [{ kind: 'raw', text: '2026-12-09' }]);
        h.state.set({ ...h.state(), documentInput: { kind: 'raw', text: '2026-12-' } });
        const recovery = h.update().context;
        assert.equal(recovery.surfaces.length, 2);
        assert.equal(recovery.surfaces[0].text, '2026-12-');
        assert.equal(recovery.surfaces[1].identity, native.identity);
        assert.equal(recovery.surfaces[1].text, '');
        h.state.set({ ...h.state(), documentInput: { kind: 'raw', text: '2026-12-09' } });
        const corrected = h.update().context;
        assert.equal(corrected.surfaces.length, 1);
        assert.equal(corrected.surfaces[0].identity, native.identity);
        assert.equal(corrected.surfaces[0].text, '2026-12-09');
        assert.equal(
            recovery.observe({
                kind: 'text',
                surface: recovery.surfaces[0].identity,
                text: 'stale',
            }).admitted,
            false,
        );
        h.state.set({ ...h.state(), clearAction: undefined });
        assert.equal(h.update().context.surfaces.length, 2);
        assert.equal(h.edits.length, 1);
    } finally {
        h.close();
    }
});
