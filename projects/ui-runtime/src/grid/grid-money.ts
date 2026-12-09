/** SPDX-License-Identifier: Apache-2.0 */
import type { GridColumn, GridRow } from './grid-definition.js';
import { createAurMoneyProfile } from '../i18n/money-profile.js';
import type { AurValueFormat } from '../i18n/value-format.js';

// Presentation does not impose a validation policy on rows or calculate amounts.
const displayPolicy = { required: false, nullable: true, allowExponent: false } as const;

export function validateGridMoney(column: GridColumn): void {
    const money = column.money;
    if (money === undefined) return;
    if (!money || typeof money !== 'object' || column.valueFormat !== undefined)
        throw new RangeError('Grid money requires exclusive monetary presentation options');
    const { currency, ...options } = money;
    if (typeof currency === 'string') {
        createAurMoneyProfile({ ...options, currency }, displayPolicy);
        return;
    }
    if (
        !currency ||
        typeof currency !== 'object' ||
        Reflect.ownKeys(currency).length !== 1 ||
        !Object.hasOwn(currency, 'field') ||
        typeof currency.field !== 'string' ||
        !currency.field.trim()
    )
        throw new RangeError('Grid currency reference requires an immediate row property');
    // JPY has zero minor units: check the declaration without assuming the row currency.
    createAurMoneyProfile({ ...options, currency: 'JPY' }, displayPolicy);
}

/** Resolve display metadata from the current row, never from another row or the active locale. */
export function resolveGridValueFormat(
    row: GridRow,
    column: GridColumn,
): AurValueFormat | undefined {
    const money = column.money;
    if (money === undefined) return column.valueFormat;
    const { currency, ...options } = money;
    if (typeof currency === 'string')
        return createAurMoneyProfile({ ...options, currency }, displayPolicy).format;
    const field = currency.field;
    const code = Object.hasOwn(row.values, field) ? row.values[field] : undefined;
    if (typeof code !== 'string' || !/^[A-Za-z]{3}$/.test(code)) return undefined;
    try {
        return createAurMoneyProfile({ ...options, currency: code }, displayPolicy).format;
    } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        // The row currency can make the requested additional scale unrepresentable.
        return undefined;
    }
}
