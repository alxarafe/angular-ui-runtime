/** SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ElementRef, Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurI18n,
    createAurMoneyProfile,
    DetailGrid,
    formatAurValue,
    provideAurI18n,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { validateGrid } from '../out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js';
import { DetailGridCellFocus } from '../out-tsc/tests/projects/ui-runtime/src/grid/detail-grid-cell-focus.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';

const amount = '18446744073709551615.3400';
const column = {
    id: 'amount',
    field: 'amount',
    label: 'Amount',
    artifact: 'field.DECIMAL',
    money: { currency: 'EUR', currencyPosition: 'after' },
    displayOnly: true,
};
const row = { key: 'a', label: 'A', values: { amount }, contexts: { amount: { readOnly: false } } };
const initial = {
    id: 'lines',
    label: 'Lines',
    path: [{ kind: 'property', name: 'lines' }],
    columns: [column],
    rows: [row],
    ordered: false,
    readOnly: false,
    allowAdd: false,
    allowRemove: false,
    allowReorder: false,
};
function fixture() {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    const grid = runInInjectionContext(injector, () => new DetailGrid());
    grid.context = signal(initial);
    return { injector, grid };
}

test('derived column never emits edit, touch or page intents; ordinary columns retain existing behavior', () => {
    const { injector, grid } = fixture();
    try {
        const events = [];
        for (const output of [grid.gridChange, grid.gridEdit, grid.gridPage, grid.gridTouched])
            output.subscribe((event) => events.push(event));
        assert.equal(grid.cell(row, column).readOnly, true);
        assert.equal(grid.regionalCell(row, column), false);
        grid.edit('a', 'amount', '0');
        grid.editInput('a', 'amount', { kind: 'value', value: '0' });
        grid.touch('a', 'amount');
        grid.page('a', 'amount', 'next');
        assert.deepEqual(events, []);
        const editable = { ...column, displayOnly: false };
        grid.context.set({ ...initial, columns: [editable] });
        assert.equal(grid.cell(row, editable).readOnly, false);
        grid.edit('a', 'amount', '0');
        assert.equal(events.length, 1);
        assert.equal(events[0].value, '0');
        grid.context.set({ ...initial, columns: [editable], readOnly: true });
        assert.equal(grid.regionalCell(row, editable), true);
        assert.throws(
            () => validateGrid({ ...initial, columns: [{ ...column, displayOnly: 'true' }] }, true),
            /display capability/,
        );
    } finally {
        injector.destroy();
    }
});

test('single derived value shares exact monetary formatting and respects explicit display and raw/absent slots', () => {
    const { injector, grid } = fixture();
    try {
        for (const locale of ['es-ES', 'en-GB']) {
            injector.get(AurI18n).setLocale(locale);
            assert.equal(
                grid.derivedCellText(row, column),
                formatAurValue(amount, locale, { kind: 'currency', ...column.money }),
            );
        }
        assert.equal(grid.derivedCellText({ ...row, displayValues: { amount: '' } }, column), '');
        const bound = (documentInput, moneyProfile) => ({
            ...row,
            contexts: { amount: { documentInput, moneyProfile } },
        });
        assert.equal(grid.derivedCellText(bound({ kind: 'raw', text: '1e-' }), column), '1e-');
        assert.equal(grid.derivedCellText(bound({ kind: 'absent' }), column), '—');
        assert.equal(grid.derivedCellText(bound({ kind: 'value', value: null }), column), '—');
        assert.equal(
            grid.derivedCellText(bound({ kind: 'value', value: '12.34' }), column),
            '12.34',
        );
        const profile = createAurMoneyProfile(
            { currency: 'JPY', precision: 2 },
            { required: false, nullable: true, allowExponent: false },
        );
        assert.equal(
            grid.derivedCellText(bound({ kind: 'value', value: '12.34' }, profile), column),
            formatAurValue('12.34', 'en-GB', profile.format),
        );
        assert.equal(row.values.amount, amount);
    } finally {
        injector.destroy();
    }
});

test('derived focus target reveals the current connected node and rejects disabled or detached nodes', () => {
    const document = { activeElement: null };
    let focusable = true,
        disabled = false,
        scrolled = 0;
    const root = {
        isConnected: true,
        ownerDocument: document,
        hasAttribute: (name) => name === 'tabindex' && focusable,
        getAttribute: (name) => (name === 'aria-disabled' && disabled ? 'true' : null),
        focus: () => {
            document.activeElement = root;
        },
        contains: (node) => node === root,
        scrollIntoView: () => {
            scrolled++;
        },
    };
    const injector = Injector.create({
        providers: [{ provide: ElementRef, useValue: new ElementRef(root) }],
    });
    try {
        const target = runInInjectionContext(injector, () => new DetailGridCellFocus());
        assert.equal(target.focus(), true);
        assert.equal(target.focus(), true);
        assert.equal(scrolled, 2);
        disabled = true;
        assert.equal(target.focus(), false);
        disabled = false;
        focusable = false;
        assert.equal(target.focus(), false);
        focusable = true;
        root.isConnected = false;
        assert.equal(target.focus(), false);
        assert.equal(scrolled, 2);
    } finally {
        injector.destroy();
    }
});
