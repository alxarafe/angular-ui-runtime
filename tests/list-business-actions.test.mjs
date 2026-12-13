/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    ListGrid,
    provideAurI18n,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { FormActionsGate } from '../out-tsc/tests/projects/ui-runtime/src/form/form-actions-gate.js';
import { validateGrid } from '../out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';

const action = (id = 'inspect', enabled = true) => ({ id, label: id, enabled });
const row = (key) => ({
    key,
    label: 'Record ' + key,
    values: { code: '18446744073709551615' },
    actions: [action()],
});
const context = () => ({
    id: 'records',
    label: 'Records',
    columns: [{ id: 'code', label: 'Code', field: 'code' }],
    rows: [row('a'), row('b')],
    selectable: true,
    actions: [action()],
    selectionActions: [action()],
});
function host(initial = context()) {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    const grid = runInInjectionContext(injector, () => new ListGrid());
    grid.context = signal(initial);
    grid.selectedKeys = signal(undefined);
    grid.disabled = signal(false);
    grid.readOnly = signal(false);
    grid.busy = signal(false);
    const events = [],
        legacy = [];
    grid.actionSelected.subscribe((event) => events.push(event));
    grid.rowSelected.subscribe((event) => legacy.push(event));
    grid.selectionChange.subscribe((event) => legacy.push(event));
    return { grid, events, legacy, close: () => injector.destroy() };
}
function gate(grid, scope, origin) {
    const implementation = {};
    const admission = new FormActionsGate(
        (id) => grid.requestListAction(origin, id),
        () => update(),
    );
    const update = () => admission.update(grid.listActionState(scope), implementation);
    return { admission, update };
}

test('list catalogues are scoped and reject duplicate or document-parameter metadata', () => {
    validateGrid(context());
    for (const invalid of [
        { ...context(), actions: [action(), action()] },
        { ...context(), selectionActions: [{ ...action(), parameters: [] }] },
        { ...context(), rows: [{ ...row('a'), actions: [{ ...action(), rowParameters: [] }] }] },
        { ...context(), actions: [{ ...action(), enabled: 'true' }] },
        { ...context(), actions: [null] },
    ])
        assert.throws(() => validateGrid(invalid));
});
test('list and visible record actions emit immutable origins without row values or legacy events', () => {
    const h = host();
    try {
        h.grid.requestListAction({ kind: 'list' }, 'inspect');
        h.grid.requestListAction({ kind: 'row', rowKey: 'b' }, 'inspect');
        h.grid.requestListAction({ kind: 'row', rowKey: 'missing' }, 'inspect');
        h.grid.requestListAction({ kind: 'row', rowKey: 'a' }, 'forged');
        assert.deepEqual(h.events, [
            { listId: 'records', actionId: 'inspect', kind: 'list' },
            { listId: 'records', actionId: 'inspect', kind: 'row', rowKey: 'b' },
        ]);
        assert(h.events.every(Object.isFrozen));
        assert.deepEqual(h.legacy, []);
    } finally {
        h.close();
    }
});
test('controlled selection includes off-page keys, never guesses current or all visible rows', () => {
    const h = host();
    try {
        const scope = { kind: 'selection' };
        h.grid.requestListAction(scope, 'inspect');
        h.grid.selectedKeys.set([]);
        h.grid.requestListAction(scope, 'inspect');
        const keys = ['outside', 'a'];
        h.grid.selectedKeys.set(keys);
        h.grid.requestListAction(scope, 'inspect');
        keys.push('later');
        assert.deepEqual(h.events, [
            { listId: 'records', actionId: 'inspect', kind: 'selection', keys: ['outside', 'a'] },
        ]);
        assert(Object.isFrozen(h.events[0].keys));
        assert.deepEqual(h.legacy, []);
    } finally {
        h.close();
    }
});
test('selection callbacks retire on target changes, including nonempty to nonempty', () => {
    const h = host();
    try {
        h.grid.selectedKeys.set(['a', 'outside']);
        const g = gate(h.grid, ['selection'], { kind: 'selection' });
        const old = g.update().context;
        assert.deepEqual(Object.keys(old).sort(), ['actions', 'id', 'label', 'request']);
        assert.deepEqual(old.actions, [action()]);
        h.grid.selectedKeys.set(['b']);
        assert.equal(old.request('inspect'), false);
        assert.equal(g.update().context.request('inspect'), true);
        h.grid.selectedKeys.set(['a', 'outside']);
        assert.equal(old.request('inspect'), false);
        assert.deepEqual(h.events[0].keys, ['b']);
        g.admission.destroy();
    } finally {
        h.close();
    }
});
test('row callbacks retain keyed identity through reorder and retire on removal or disabled action', () => {
    const h = host();
    try {
        const g = gate(h.grid, ['row', 'b'], { kind: 'row', rowKey: 'b' });
        const old = g.update().context;
        h.grid.context.set({ ...context(), rows: [row('b'), row('a')] });
        assert.equal(old.request('inspect'), true);
        h.grid.context.set({ ...context(), rows: [row('a')] });
        assert.equal(old.request('inspect'), false);
        h.grid.context.set(context());
        assert.equal(old.request('inspect'), false);
        const live = g.update().context;
        h.grid.context.set({
            ...context(),
            rows: [row('a'), { ...row('b'), actions: [action('inspect', false)] }],
        });
        assert.equal(live.request('inspect'), false);
        assert.equal(h.events.length, 1);
        g.admission.destroy();
    } finally {
        h.close();
    }
});
test('all list action origins obey existing interaction locks and reject old list identity', () => {
    const h = host();
    try {
        h.grid.selectedKeys.set(['a']);
        const g = gate(h.grid, ['root'], { kind: 'list' });
        const old = g.update().context;
        for (const lock of [h.grid.disabled, h.grid.readOnly, h.grid.busy]) {
            lock.set(true);
            for (const scope of [
                { kind: 'list' },
                { kind: 'row', rowKey: 'a' },
                { kind: 'selection' },
            ])
                h.grid.requestListAction(scope, 'inspect');
            assert.equal(g.update().context.request('inspect'), false);
            lock.set(false);
        }
        assert.equal(old.request('inspect'), false);
        const live = g.update().context;
        h.grid.context.set({ ...context(), id: 'replacement' });
        assert.equal(live.request('inspect'), false);
        assert.deepEqual(h.events, []);
        g.admission.destroy();
    } finally {
        h.close();
    }
});
