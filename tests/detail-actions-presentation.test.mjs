/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurDetailActionsPresentation,
    DetailGrid,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideAurI18n,
    provideThemeRuntime,
    THEME_ARTIFACTS,
    EDITOR_KEYS,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DetailActionsGate } from '../out-tsc/tests/projects/ui-runtime/src/grid/detail-actions-gate.js';
import { DEFAULT_THEME, FieldProbe } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    DetailActionsProbe,
    ProjectingDetailActionsProbe,
    IncompleteDetailActionsProbe,
} from '../out-tsc/tests/tests/fixtures/detail-actions-presentations.js';

const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
const ports = ['detailRowActions', 'detailCollectionActions'];
test('detail row and collection action ports resolve independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { detailRowActions: DetailActionsProbe } },
            { ...external, components: { detailCollectionActions: DetailActionsProbe } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        const others = ['detailGrid', 'formActions', 'listGridBody', 'listPagination', 'listQuery'];
        const baseline = others.map((port) => resolver.resolveComponent(port));
        assert.equal(resolver.resolveComponent('detailRowActions'), DetailActionsProbe);
        assert.equal(
            resolver.resolveComponent('detailCollectionActions'),
            AurDetailActionsPresentation,
        );
        service.activate('external');
        assert.equal(resolver.resolveComponent('detailRowActions'), DetailActionsProbe);
        assert.equal(resolver.resolveComponent('detailCollectionActions'), DetailActionsProbe);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('detailRowActions'), DetailActionsProbe);
        assert.equal(
            resolver.resolveComponent('detailCollectionActions'),
            AurDetailActionsPresentation,
        );
        assert.deepEqual(
            others.map((port) => resolver.resolveComponent(port)),
            baseline,
        );
        for (const port of ports)
            assert.equal(
                neutral.get(ThemeResolver).resolveComponent(port),
                AurDetailActionsPresentation,
            );
        assert.equal(THEME_ARTIFACTS.length, 14);
        assert.equal(EDITOR_KEYS.length, 13);
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('detail action registration validates and freezes both non-projecting logical-focus contracts', () => {
    for (const port of ports) {
        const components = { [port]: DetailActionsProbe };
        const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
        components[port] = AurDetailActionsPresentation;
        assert.equal(registry.require('external').components[port], DetailActionsProbe);
        assert(Object.isFrozen(registry.require('external').components));
        for (const value of [
            undefined,
            null,
            {},
            FieldProbe,
            ProjectingDetailActionsProbe,
            IncompleteDetailActionsProbe,
        ])
            assert.throws(
                () =>
                    new ThemeRegistry([
                        DEFAULT_THEME,
                        { ...external, components: { [port]: value } },
                    ]),
                /Invalid detail actions presentation contract/,
            );
        for (const bad of [
            Object.create({ [port]: DetailActionsProbe }),
            Object.defineProperty({}, port, { value: DetailActionsProbe }),
            Object.defineProperty({}, port, {
                enumerable: true,
                get() {
                    throw new Error('getter invoked');
                },
            }),
        ])
            assert.throws(
                () => new ThemeRegistry([DEFAULT_THEME, { ...external, components: bad }]),
                /Invalid detail actions presentation contract/,
            );
    }
});
const action = (id, enabled = true, label = id) => ({ id, caption: id, label, enabled });
function probe() {
    let state = {
        id: 'row-a',
        label: 'Row A',
        viewKey: '["a","b"]',
        actions: [action('remove'), action('move-up', false), action('move-down')],
    };
    let implementation = DetailActionsProbe;
    const emitted = [];
    const gate = new DetailActionsGate(
        (id) => emitted.push(id),
        () => update(),
    );
    const update = () => gate.update(state, implementation);
    return {
        gate,
        emitted,
        update,
        replace: (value) => {
            state = value;
        },
        state: () => state,
        theme: (value) => {
            implementation = value;
        },
    };
}
test('detail action callbacks are immutable, scope-specific, current-capability admitted, and label refresh does not retire them', () => {
    const p = probe(),
        first = p.update();
    assert(Object.isFrozen(first.context));
    assert(Object.isFrozen(first.context.actions));
    assert(first.context.actions.every(Object.isFrozen));
    assert.equal(first.context.request('move-up'), false);
    assert.equal(first.context.request('add'), false);
    assert.equal(first.context.request({ id: 'remove' }), false);
    assert.equal(first.context.request('move-down'), true);
    p.replace({
        ...p.state(),
        label: 'Translated',
        actions: p.state().actions.map((entry) => ({ ...entry, label: 'Translated ' + entry.id })),
    });
    const translated = p.update();
    assert.equal(first.mount, translated.mount);
    assert.equal(first.context.request('remove'), true);
    assert.deepEqual(p.emitted, ['move-down', 'remove']);
    p.gate.destroy();
    assert.equal(translated.context.request('remove'), false);
});
test('detail action callbacks retire on order, identity, locks, capability removal, unmount and presentation replacement', () => {
    const p = probe();
    for (const change of [
        () => p.replace({ ...p.state(), viewKey: '["b","a"]' }),
        () => p.replace({ ...p.state(), id: 'different-row' }),
        () => p.replace({ ...p.state(), actions: [action('remove', false)] }),
        () => p.replace({ ...p.state(), actions: [action('move-down')] }),
        () => p.replace(undefined),
        () => p.theme(AurDetailActionsPresentation),
    ]) {
        const baseline = {
            id: 'row-a',
            label: 'Row A',
            viewKey: '["a","b"]',
            actions: [action('remove')],
        };
        p.theme(DetailActionsProbe);
        p.replace(baseline);
        const retired = p.update().context;
        change();
        // Refresh synchronously on request, even before a rendering update.
        assert.equal(retired.request('remove'), false);
        p.replace(baseline);
        p.theme(DetailActionsProbe);
        const current = p.update().context;
        assert.equal(retired.request('remove'), false);
        assert.equal(current.request('remove'), true);
    }
    assert.deepEqual(p.emitted, Array(6).fill('remove'));
    p.gate.destroy();
});
const path = [{ kind: 'property', name: 'items' }];
const row = (key) => ({ key, label: 'Repeated', values: { value: '18446744073709551615' } });
const initial = {
    id: 'items',
    label: 'Items',
    path,
    ordered: true,
    readOnly: false,
    allowAdd: true,
    allowRemove: true,
    allowReorder: true,
    columns: [{ id: 'value', label: 'Value', field: 'value', artifact: 'field.INTEGER' }],
    rows: [row('a /?#'), row('b'), row('c')],
};
test('DetailGrid computes actions and exact keyed structural intentions; locks and capabilities remain host-owned', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    const grid = runInInjectionContext(injector, () => new DetailGrid());
    grid.context = signal(initial);
    grid.readOnly = signal(false);
    const events = [];
    grid.gridChange.subscribe((event) => events.push(event));
    try {
        const state = (key) => grid.detailActionsState(key);
        const request = (key, id) => grid.requestDetailAction(key, id);
        const available = (key) => state(key)?.actions.map(({ id, enabled }) => [id, enabled]);
        assert.deepEqual(available(undefined), [['add', true]]);
        assert.deepEqual(available('a /?#'), [
            ['remove', true],
            ['move-up', false],
            ['move-down', true],
        ]);
        assert.deepEqual(available('c'), [
            ['remove', true],
            ['move-up', true],
            ['move-down', false],
        ]);
        assert.equal(state('missing'), undefined);
        assert.equal(state('a /?#').actions[0].label, 'Remove Repeated (row 1)');
        request('a /?#', 'move-up');
        request('c', 'move-down');
        request('missing', 'remove');
        request('b', 'add');
        request(undefined, 'remove');
        assert.deepEqual(events, []);
        request('b', 'move-up');
        request('b', 'move-down');
        request('a /?#', 'remove');
        request(undefined, 'add');
        const expected = [
            { kind: 'move-row', key: 'b', before: 'a /?#' },
            { kind: 'move-row', key: 'b', before: null },
            { kind: 'remove-row', key: 'a /?#' },
            { kind: 'add-row' },
        ].map((event) => ({ ...event, collectionId: 'items', collectionPath: path }));
        assert.deepEqual(events, expected);
        assert(events.every(Object.isFrozen));
        assert.equal(grid.context(), initial);
        for (const locked of [
            { ...initial, disabled: true },
            { ...initial, readOnly: true },
        ]) {
            grid.context.set(locked);
            assert(available('b').every(([, enabled]) => !enabled));
            request('b', 'remove');
            request(undefined, 'add');
        }
        grid.context.set(initial);
        grid.readOnly.set(true);
        request('b', 'move-up');
        grid.readOnly.set(false);
        grid.context.set({ ...initial, ordered: false, allowAdd: false, allowRemove: false });
        assert.equal(state('b'), undefined);
        assert.equal(state(undefined), undefined);
        request('b', 'remove');
        request('b', 'move-down');
        request(undefined, 'add');
        assert.deepEqual(events, expected);
    } finally {
        injector.destroy();
    }
});
