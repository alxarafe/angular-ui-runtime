/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector } from '@angular/core';
import {
    AurDetailGridBodyPresentation,
    ThemeRegistry,
    ThemeResolver,
    ThemeService,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { DetailGridPlacementSession } from '../out-tsc/tests/projects/ui-runtime/src/grid/detail-grid-placement.js';
import { DEFAULT_THEME, FieldProbe } from '../out-tsc/tests/tests/fixtures/theme-components.js';
import {
    DetailBodyProbe,
    ProjectingDetailBodyProbe,
    IncompleteDetailBodyProbe,
} from '../out-tsc/tests/tests/fixtures/detail-grid-body-presentations.js';
const external = { id: 'external', cssClass: 'theme-external' };
const css = { id: 'css-only', cssClass: 'theme-css-only' };
test('detail body resolves independently through active, Default and neutral', () => {
    const injector = Injector.create({
        providers: provideThemeRuntime([
            { ...DEFAULT_THEME, components: { detailGridBody: DetailBodyProbe } },
            { ...external, components: { detailGridBody: AurDetailGridBodyPresentation } },
            css,
        ]),
    });
    const neutral = Injector.create({ providers: provideThemeRuntime([DEFAULT_THEME, css]) });
    try {
        const resolver = injector.get(ThemeResolver),
            service = injector.get(ThemeService);
        const ports = ['detailGrid', 'detailRowActions', 'detailCollectionActions', 'listGridBody'];
        const previous = ports.map((port) => resolver.resolveComponent(port));
        assert.equal(resolver.resolveComponent('detailGridBody'), DetailBodyProbe);
        service.activate('external');
        assert.equal(resolver.resolveComponent('detailGridBody'), AurDetailGridBodyPresentation);
        service.activate('css-only');
        assert.equal(resolver.resolveComponent('detailGridBody'), DetailBodyProbe);
        assert.deepEqual(
            ports.map((port) => resolver.resolveComponent(port)),
            previous,
        );
        assert.equal(
            neutral.get(ThemeResolver).resolveComponent('detailGridBody'),
            AurDetailGridBodyPresentation,
        );
    } finally {
        injector.destroy();
        neutral.destroy();
    }
});
test('detail body registry requires a standalone non-projecting logical-region presentation', () => {
    const components = { detailGridBody: DetailBodyProbe };
    const registry = new ThemeRegistry([DEFAULT_THEME, { ...external, components }]);
    components.detailGridBody = AurDetailGridBodyPresentation;
    assert.equal(registry.require('external').components.detailGridBody, DetailBodyProbe);
    assert(Object.isFrozen(registry.require('external').components));
    for (const value of [
        undefined,
        null,
        {},
        FieldProbe,
        ProjectingDetailBodyProbe,
        IncompleteDetailBodyProbe,
    ]) {
        assert.throws(
            () =>
                new ThemeRegistry([
                    DEFAULT_THEME,
                    { ...external, components: { detailGridBody: value } },
                ]),
            /Invalid detail grid body presentation contract/,
        );
    }
    for (const components of [
        Object.create({ detailGridBody: DetailBodyProbe }),
        Object.defineProperty({}, 'detailGridBody', { value: DetailBodyProbe }),
        Object.defineProperty({}, 'detailGridBody', {
            enumerable: true,
            get() {
                throw new Error('getter invoked');
            },
        }),
    ]) {
        assert.throws(
            () => new ThemeRegistry([DEFAULT_THEME, { ...external, components }]),
            /Invalid detail grid body presentation contract/,
        );
    }
});
const model = () => {
    const row = {
        key: 'a /?#',
        label: 'Repeated',
        values: { amount: '18446744073709551615.000000001e-' },
    };
    const column = { id: 'amount', field: 'amount', label: 'Amount', artifact: 'field.DECIMAL' };
    return {
        id: 'scope',
        label: 'Items',
        emptyLabel: 'Empty',
        actionsLabel: 'Actions',
        columns: [column],
        rows: [
            {
                key: row.key,
                label: row.label,
                cells: [{ columnId: column.id, key: 'cell', context: { $implicit: row, column } }],
                actions: { key: 'row', context: { $implicit: row } },
            },
        ],
    };
};
const probe = () => {
    const events = [];
    const owner = {
        mount: (...args) => events.push(['mount', ...args]),
        release: (...args) => events.push(['release', ...args]),
    };
    return { events, owner, session: new DetailGridPlacementSession(owner), cell: {}, row: {} };
};
test('placement model is immutable metadata only and claims forward exact private fragments', () => {
    const p = probe(),
        state = model(),
        context = p.session.project(state, p.cell, p.row);
    assert(Object.isFrozen(context));
    assert(Object.isFrozen(context.columns[0]));
    assert(Object.isFrozen(context.rows[0].cells[0].placement));
    assert.deepEqual(context.columns, [{ id: 'amount', label: 'Amount' }]);
    assert.deepEqual(Object.keys(context.rows[0]).sort(), ['actions', 'cells', 'key', 'label']);
    assert(!JSON.stringify(context).includes('18446744073709551615'));
    const cell = context.rows[0].cells[0].placement,
        row = context.rows[0].actions;
    const a = {},
        b = {};
    assert.throws(() => p.session.assertComplete(), /Incomplete/);
    assert.equal(p.session.claim(cell, a), 'cell');
    assert.equal(p.session.claim(row, b), 'row');
    p.session.assertComplete();
    assert.deepEqual(p.events, [
        ['mount', 'cell', p.cell, state.rows[0].cells[0].context, a],
        ['mount', 'row', p.row, state.rows[0].actions.context, b],
    ]);
});
test('placements reject fabricated, foreign, stale, duplicate and retired references without forwarding', () => {
    const p = probe(),
        other = probe(),
        state = model();
    const first = p.session.project(state, p.cell, p.row).rows[0];
    const foreign = other.session.project(state, p.cell, p.row).rows[0].cells[0].placement;
    const a = {},
        b = {},
        cell = first.cells[0].placement;
    for (const invalid of [{ ...cell }, foreign, null])
        assert.throws(() => p.session.claim(invalid, a), /Invalid or retired/);
    p.session.claim(cell, a);
    assert.throws(() => p.session.claim(cell, b), /Duplicate/);
    const next = p.session.project(state, p.cell, p.row).rows[0];
    assert.throws(() => p.session.claim(cell, a), /Invalid or retired/);
    p.session.claim(next.cells[0].placement, a);
    p.session.claim(next.actions, b);
    p.session.assertComplete();
    p.session.retire();
    p.session.release('cell', a);
    assert.throws(() => p.session.claim(next.cells[0].placement, a), /Invalid or retired/);
    assert.equal(p.events.length, 3);
});
test('placement removal releases only its own target and duplicate identities are rejected', () => {
    const p = probe(),
        state = model();
    const first = p.session.project(state, p.cell, p.row).rows[0],
        a = {},
        b = {};
    p.session.claim(first.cells[0].placement, a);
    p.session.claim(first.actions, b);
    p.session.release('cell', b);
    p.session.assertComplete();
    p.session.project({ ...state, rows: [] }, p.cell, p.row);
    assert.throws(() => p.session.assertComplete(), /Incomplete/);
    p.session.release('cell', a);
    p.session.release('row', b);
    p.session.assertComplete();
    assert.deepEqual(p.events.slice(-2), [
        ['release', 'cell', a],
        ['release', 'row', b],
    ]);
    assert.throws(
        () => p.session.project({ ...state, rows: [state.rows[0], state.rows[0]] }, p.cell, p.row),
        /Duplicate detail grid placement identity/,
    );
});

test('numeric column metadata reaches the presentation without raw field definitions', () => {
    const p = probe(),
        state = model();
    state.columns = [{ ...state.columns[0], numeric: true }];
    const context = p.session.project(state, p.cell, p.row);
    assert.deepEqual(context.columns, [{ id: 'amount', label: 'Amount', numeric: true }]);
    assert(Object.isFrozen(context.columns[0]));
});
