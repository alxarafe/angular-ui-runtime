import assert from 'node:assert/strict';
import test from 'node:test';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import {
    AurI18n,
    createAurMoneyProfile,
    DetailGrid,
    formatAurValue,
    ListGrid,
    provideAurI18n,
    provideThemeRuntime,
} from '../out-tsc/tests/projects/ui-runtime/src/public-api.js';
import { validateGrid } from '../out-tsc/tests/projects/ui-runtime/src/grid/grid-definition.js';
import { resolveGridValueFormat } from '../out-tsc/tests/projects/ui-runtime/src/grid/grid-money.js';
import { DEFAULT_THEME } from '../out-tsc/tests/tests/fixtures/theme-components.js';

const amount = '18446744073709551615.123456';
const column = {
    id: 'amount',
    field: 'amount',
    label: 'Amount',
    artifact: 'field.DECIMAL',
    money: { currency: { field: 'currency' }, precision: 2, currencyPosition: 'after' },
};
const row = (key, currency, value = amount) => ({
    key,
    label: key,
    values: { amount: value, currency },
});
const base = { id: 'money', label: 'Money', columns: [column], rows: [] };
const policy = { required: false, nullable: true, allowExponent: false };
const expected = (value, currency, locale) =>
    formatAurValue(value, locale, {
        ...column.money,
        kind: 'currency',
        currency,
        allowExponent: false,
        currencyDisplay: 'symbol',
    });

test('grid money resolves fixed and per-row currency without altering the exact amount', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const list = runInInjectionContext(injector, () => new ListGrid());
        const rows = [row('a', 'EUR'), row('b', 'JPY', '12'), row('c', 'KWD', '12.3')];
        const before = JSON.stringify(rows);
        validateGrid({ ...base, rows });
        for (const locale of ['es-ES', 'en-GB']) {
            injector.get(AurI18n).setLocale(locale);
            for (const entry of [...rows].reverse()) {
                assert.equal(
                    list.displayCell(entry, column),
                    expected(entry.values.amount, entry.values.currency, locale),
                );
            }
            const fixed = { ...column, money: { ...column.money, currency: 'USD' } };
            assert.equal(list.displayCell(rows[0], fixed), expected(amount, 'USD', locale));
            assert.equal(
                list.displayCell({ ...rows[0], displayValues: { amount: '' } }, column),
                '',
            );
        }
        assert.equal(JSON.stringify(rows), before);
        assert.notEqual(
            list.displayCell(rows[0], column),
            list.displayCell(row('a', 'JPY'), column),
        );
    } finally {
        injector.destroy();
    }
});

test('unresolved currency never uses a previous row, inherited property or guessed code', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const list = runInInjectionContext(injector, () => new ListGrid());
        assert.notEqual(list.displayCell(row('a', 'EUR'), column), amount);
        for (const currency of [null, true, '', 'EURO', '12'])
            assert.equal(list.displayCell(row('a', currency), column), amount);
        for (const values of [
            { amount },
            Object.assign(Object.create({ currency: 'EUR' }), { amount }),
        ])
            assert.equal(list.displayCell({ key: 'a', label: 'a', values }, column), amount);
        assert.equal(
            resolveGridValueFormat(row('a', 'EUR'), {
                ...column,
                money: { ...column.money, precision: 100 },
            }),
            undefined,
        );
    } finally {
        injector.destroy();
    }
});

test('admission rejects conflicting options and malformed money references', () => {
    for (const invalid of [
        { ...column, valueFormat: { kind: 'decimal' } },
        { ...column, money: null },
        { ...column, money: { currency: { field: '' } } },
        { ...column, money: { currency: { field: 'currency', extra: true } } },
        { ...column, money: { currency: 'EUR', precision: -1 } },
        { ...column, money: { currency: { field: 'currency' }, currencyPosition: 'center' } },
    ])
        assert.throws(() => validateGrid({ ...base, columns: [invalid] }));
});

test('detail grids keep the monetary editor and do not append duplicate or stale regional text', () => {
    const injector = Injector.create({
        providers: [provideAurI18n(), provideThemeRuntime([DEFAULT_THEME])],
    });
    try {
        const detail = runInInjectionContext(injector, () => new DetailGrid());
        const original = row('a', 'EUR', '12.34');
        const context = {
            ...base,
            path: [{ kind: 'property', name: 'lines' }],
            ordered: false,
            readOnly: true,
            allowAdd: false,
            allowRemove: false,
            allowReorder: false,
            rows: [original],
        };
        detail.context = signal(context);
        assert.equal(detail.regionalCell(original, column), true);
        const profile = createAurMoneyProfile({ currency: 'EUR', precision: 2 }, policy);
        for (const moneyProfile of [profile, undefined]) {
            const documentInput = { kind: 'value', value: '12.34' };
            const bound = {
                ...original,
                contexts: { amount: { documentInput, moneyProfile } },
            };
            detail.context.set({ ...context, rows: [bound] });
            assert.equal(detail.regionalCell(bound, column), false);
            assert.equal(detail.cell(bound, column).moneyProfile, moneyProfile);
            assert.equal(detail.cell(bound, column).documentInput, documentInput);
            assert.equal(
                detail.regionalCell({ ...bound, displayValues: { amount: '' } }, column),
                true,
            );
        }
        detail.context.set({ ...context, readOnly: false });
        assert.equal(detail.regionalCell(original, column), false);
    } finally {
        injector.destroy();
    }
});
